import { ProcessingAttempt, type AttemptOutcome } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";

type AttemptRow = {
  id: string;
  videoId: string;
  stage: string;
  attemptNumber: number;
  outcome: string;
  failureReason: string | null;
  startedAt: Date;
  endedAt: Date | null;
};

type PrismaAttemptDelegate = {
  create(input: { data: AttemptRow }): Promise<AttemptRow>;
  count(input: { where: { videoId: string; stage: string } }): Promise<number>;
  findMany(input: { where: { videoId: string }; orderBy: { startedAt: "asc" } }): Promise<AttemptRow[]>;
};

export type PrismaProcessingAttemptClient = {
  processingAttempt: PrismaAttemptDelegate;
};

export class PrismaProcessingAttemptRepository implements ProcessingAttemptRepository {
  constructor(private readonly prisma: PrismaProcessingAttemptClient) {}

  async append(attempt: ProcessingAttempt): Promise<void> {
    await this.prisma.processingAttempt.create({
      data: {
        id: attempt.id,
        videoId: attempt.videoId,
        stage: attempt.stage,
        attemptNumber: attempt.attemptNumber,
        outcome: attempt.outcome,
        failureReason: attempt.failureReason,
        startedAt: attempt.startedAt,
        endedAt: attempt.endedAt,
      },
    });
  }

  async countForVideoStage(videoId: string, stage: ProcessingStageValue): Promise<number> {
    return this.prisma.processingAttempt.count({ where: { videoId, stage } });
  }

  async findByVideoId(videoId: string): Promise<ProcessingAttempt[]> {
    const rows = await this.prisma.processingAttempt.findMany({
      where: { videoId },
      orderBy: { startedAt: "asc" },
    });
    return rows.map((row) =>
      ProcessingAttempt.restore({
        id: row.id,
        videoId: row.videoId,
        stage: row.stage as ProcessingStageValue,
        attemptNumber: row.attemptNumber,
        outcome: row.outcome as AttemptOutcome,
        failureReason: row.failureReason,
        startedAt: row.startedAt,
        endedAt: row.endedAt,
      }),
    );
  }
}
