import type {
  ProcessingStatusQueries,
  ProcessingStatusReadModel,
} from "@/domain/video/processing-status.queries";

type StatusRow = {
  id: string;
  userId: string;
  status: string;
  currentStage: string | null;
  currentAttempt: number;
  nextAttemptAt: Date | null;
  failureReason: string | null;
  detectedLanguage: string | null;
};

type PrismaVideoStatusDelegate = {
  findUnique(input: {
    where: { id: string };
    select: Record<keyof StatusRow, true>;
  }): Promise<StatusRow | null>;
};

export type PrismaProcessingStatusClient = {
  video: PrismaVideoStatusDelegate;
};

export class PrismaProcessingStatusQueries implements ProcessingStatusQueries {
  constructor(private readonly prisma: PrismaProcessingStatusClient) {}

  async findByVideoId(videoId: string): Promise<ProcessingStatusReadModel | null> {
    const row = await this.prisma.video.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        userId: true,
        status: true,
        currentStage: true,
        currentAttempt: true,
        nextAttemptAt: true,
        failureReason: true,
        detectedLanguage: true,
      },
    });
    if (!row) return null;
    const stage = row.status === "ready" ? null : row.currentStage;
    return {
      videoId: row.id,
      userId: row.userId,
      status: row.status,
      stage,
      attempt: row.status === "ready" ? 0 : row.currentAttempt,
      nextAttemptAt: row.nextAttemptAt?.toISOString() ?? null,
      failureReason: row.failureReason,
      detectedLanguage: row.detectedLanguage,
    };
  }
}
