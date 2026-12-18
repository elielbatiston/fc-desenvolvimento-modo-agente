import { Id } from "@/domain/_shared/id.vo";
import type { Transcription } from "@/domain/transcription/transcription.entity";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import {
  toTranscriptionEntity,
  toTranscriptionWrite,
  type TranscriptionRow,
} from "./transcription.mapper";

type SegmentInsert = {
  id: string;
  segmentIndex: number;
  startSeconds: string;
  endSeconds: string;
  text: string;
};

type PrismaTranscriptionDelegate = {
  findUnique(input: {
    where: { videoId: string };
    include: { segments: true };
  }): Promise<TranscriptionRow | null>;
  deleteMany(input: { where: { videoId: string } }): Promise<unknown>;
  create(input: {
    data: {
      id: string;
      videoId: string;
      detectedLanguage: string | null;
      createdAt: Date;
      updatedAt: Date;
      segments: { create: SegmentInsert[] };
    };
  }): Promise<TranscriptionRow>;
};

export type PrismaTranscriptionClient = {
  transcription: PrismaTranscriptionDelegate;
};

export class PrismaTranscriptionRepository implements TranscriptionRepository {
  constructor(private readonly prisma: PrismaTranscriptionClient) {}

  async findByVideoId(videoId: string): Promise<Transcription | null> {
    const row = await this.prisma.transcription.findUnique({
      where: { videoId },
      include: { segments: true },
    });
    return row ? toTranscriptionEntity(row) : null;
  }

  async replaceForVideo(transcription: Transcription): Promise<void> {
    const data = toTranscriptionWrite(transcription);
    await this.prisma.transcription.deleteMany({ where: { videoId: data.videoId } });
    const now = new Date();
    await this.prisma.transcription.create({
      data: {
        id: data.id,
        videoId: data.videoId,
        detectedLanguage: data.detectedLanguage,
        createdAt: now,
        updatedAt: now,
        segments: {
          create: data.segments.map((segment, index) => ({
            id: Id.generateValue(),
            segmentIndex: index,
            startSeconds: segment.startSeconds,
            endSeconds: segment.endSeconds,
            text: segment.text,
          })),
        },
      },
    });
  }

  async deleteByVideoId(videoId: string): Promise<void> {
    await this.prisma.transcription.deleteMany({ where: { videoId } });
  }
}
