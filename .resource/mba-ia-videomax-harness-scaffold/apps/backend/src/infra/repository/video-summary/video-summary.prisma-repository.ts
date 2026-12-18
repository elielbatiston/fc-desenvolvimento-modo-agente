import type { VideoSummary } from "@/domain/video-summary/video-summary.entity";
import type { VideoSummaryRepository } from "@/domain/video-summary/video-summary.repository";
import {
  toVideoSummaryEntity,
  toVideoSummaryWrite,
  type VideoSummaryRow,
} from "./video-summary.mapper";

type PrismaVideoSummaryDelegate = {
  findUnique(input: { where: { videoId: string } }): Promise<VideoSummaryRow | null>;
  upsert(input: {
    where: { videoId: string };
    create: {
      id: string;
      videoId: string;
      overview: string;
      keyTopics: string[];
      createdAt: Date;
      updatedAt: Date;
    };
    update: { overview: string; keyTopics: string[]; updatedAt: Date };
  }): Promise<VideoSummaryRow>;
  deleteMany(input: { where: { videoId: string } }): Promise<unknown>;
};

export type PrismaVideoSummaryClient = {
  videoSummary: PrismaVideoSummaryDelegate;
};

export class PrismaVideoSummaryRepository implements VideoSummaryRepository {
  constructor(private readonly prisma: PrismaVideoSummaryClient) {}

  async findByVideoId(videoId: string): Promise<VideoSummary | null> {
    const row = await this.prisma.videoSummary.findUnique({ where: { videoId } });
    return row ? toVideoSummaryEntity(row) : null;
  }

  async replaceForVideo(summary: VideoSummary): Promise<void> {
    const data = toVideoSummaryWrite(summary);
    const now = new Date();
    await this.prisma.videoSummary.upsert({
      where: { videoId: data.videoId },
      create: {
        id: data.id,
        videoId: data.videoId,
        overview: data.overview,
        keyTopics: data.keyTopics,
        createdAt: now,
        updatedAt: now,
      },
      update: {
        overview: data.overview,
        keyTopics: data.keyTopics,
        updatedAt: now,
      },
    });
  }

  async deleteByVideoId(videoId: string): Promise<void> {
    await this.prisma.videoSummary.deleteMany({ where: { videoId } });
  }
}
