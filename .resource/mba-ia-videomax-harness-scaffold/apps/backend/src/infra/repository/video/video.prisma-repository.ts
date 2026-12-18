import type { Video } from "@/domain/video/video.entity";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import type { VideoId } from "@/domain/video/video-id.vo";
import {
  toVideoEntity,
  toVideoPersistence,
  type VideoPersistenceRecord,
  type VideoPersistenceWrite,
} from "./video.mapper";

type PrismaVideoDelegate = {
  findUnique(input: { where: { id: string } }): Promise<VideoPersistenceRecord | null>;
  findMany(input: {
    where: Record<string, unknown>;
    orderBy?: { uploadedAt: "desc" } | { nextAttemptAt: "asc" };
  }): Promise<VideoPersistenceRecord[]>;
  upsert(input: {
    where: { id: string };
    create: VideoPersistenceWrite;
    update: Omit<VideoPersistenceWrite, "id" | "uploadedAt">;
  }): Promise<VideoPersistenceRecord>;
  update(input: {
    where: { id: string };
    data: Record<string, unknown>;
  }): Promise<VideoPersistenceRecord>;
  updateMany(input: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Promise<{ count: number }>;
  deleteMany(input: { where: { id: string } }): Promise<{ count: number }>;
};

export type PrismaVideoClient = {
  video: PrismaVideoDelegate;
};

export class PrismaVideoRepository implements VideoRepository {
  constructor(private readonly prisma: PrismaVideoClient) {}

  async findById(id: VideoId): Promise<Video | null> {
    const row = await this.prisma.video.findUnique({ where: { id: id.value } });
    return row ? toVideoEntity(row) : null;
  }

  async findByOwner(userId: string): Promise<Video[]> {
    const rows = await this.prisma.video.findMany({
      where: { userId },
      orderBy: { uploadedAt: "desc" },
    });
    return rows.map(toVideoEntity);
  }

  async save(video: Video): Promise<void> {
    const row = toVideoPersistence(video);
    await this.prisma.video.upsert({
      where: { id: row.id },
      create: row,
      update: {
        userId: row.userId,
        originalFilename: row.originalFilename,
        title: row.title,
        description: row.description,
        fileSizeBytes: row.fileSizeBytes,
        durationSeconds: row.durationSeconds,
        containerFormat: row.containerFormat,
        storagePath: row.storagePath,
        thumbnailPath: row.thumbnailPath,
        thumbnailState: row.thumbnailState,
        status: row.status,
        failureReason: row.failureReason,
        updatedAt: row.updatedAt,
        currentStage: row.currentStage,
        currentAttempt: row.currentAttempt,
        nextAttemptAt: row.nextAttemptAt,
        leaseOwner: row.leaseOwner,
        leaseExpiresAt: row.leaseExpiresAt,
        detectedLanguage: row.detectedLanguage,
        folderId: row.folderId,
      },
    });
  }

  async delete(id: VideoId): Promise<boolean> {
    const result = await this.prisma.video.deleteMany({ where: { id: id.value } });
    return result.count > 0;
  }

  async claimNextProcessable(input: ClaimNextInput): Promise<Video | null> {
    const candidates = await this.prisma.video.findMany({
      where: {
        status: { in: ["validating", "transcribing", "summarizing"] },
        currentStage: { in: ["validate", "transcribe", "summarize"] },
        nextAttemptAt: { lte: input.now },
        OR: [
          { leaseOwner: null },
          { leaseExpiresAt: null },
          { leaseExpiresAt: { lte: input.now } },
        ],
      } as Record<string, unknown>,
      orderBy: { nextAttemptAt: "asc" },
    });
    const row = candidates[0];
    if (!row) return null;
    const claimed = await this.prisma.video.updateMany({
      where: {
        id: row.id,
        OR: [
          { leaseOwner: null },
          { leaseExpiresAt: null },
          { leaseExpiresAt: { lte: input.now } },
        ],
      },
      data: {
        leaseOwner: input.workerId,
        leaseExpiresAt: input.leaseUntil,
        updatedAt: input.now,
      },
    });
    if (claimed.count === 0) return null;
    const entity = toVideoEntity(row);
    entity.claim(input.workerId, input.leaseUntil, input.now);
    return entity;
  }

  async findByLease(workerId: string): Promise<Video[]> {
    const rows = await this.prisma.video.findMany({ where: { leaseOwner: workerId } });
    return rows.map(toVideoEntity);
  }

  async findDueForRetry(now: Date): Promise<Video[]> {
    const rows = await this.prisma.video.findMany({
      where: {
        status: { in: ["validating", "transcribing", "summarizing"] },
        nextAttemptAt: { lte: now },
      },
      orderBy: { nextAttemptAt: "asc" },
    });
    return rows.map(toVideoEntity);
  }

  async releaseLease(id: VideoId): Promise<void> {
    await this.prisma.video.update({
      where: { id: id.value },
      data: { leaseOwner: null, leaseExpiresAt: null },
    });
  }
}
