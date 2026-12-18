import type { ClaimNextProcessableVideoUseCase } from "@/usecase/pipeline/claim-next-processable-video.usecase";
import type { RunValidateStageUseCase } from "@/usecase/pipeline/run-validate-stage.usecase";
import type { RunTranscribeStageUseCase } from "@/usecase/pipeline/run-transcribe-stage.usecase";
import type { RunSummarizeStageUseCase } from "@/usecase/pipeline/run-summarize-stage.usecase";
import type { VideoRepository } from "@/domain/video/video.repository";
import { VideoId } from "@/domain/video/video-id.vo";
import type { PipelineLogger } from "./pipeline-logger";

export type PipelineWorkerConfig = {
  workerId: string;
  leaseTtlSeconds: number;
  pollIntervalMs: number;
};

export class PipelineWorker {
  private running = false;
  private stopped = true;

  constructor(
    private readonly config: PipelineWorkerConfig,
    private readonly claimNext: ClaimNextProcessableVideoUseCase,
    private readonly validate: RunValidateStageUseCase,
    private readonly transcribe: RunTranscribeStageUseCase,
    private readonly summarize: RunSummarizeStageUseCase,
    private readonly videos: VideoRepository,
    private readonly logger: PipelineLogger,
  ) {}

  async tick(): Promise<boolean> {
    const claimed = await this.claimNext.execute({
      workerId: this.config.workerId,
      leaseTtlSeconds: this.config.leaseTtlSeconds,
    });
    if (!claimed) return false;
    await this.runStage(claimed.videoId, claimed.stage, claimed.attempt);
    return true;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.stopped = false;
    void this.loop();
  }

  async stop(): Promise<void> {
    this.running = false;
    while (!this.stopped) {
      await sleep(10);
    }
  }

  private async loop(): Promise<void> {
    while (this.running) {
      try {
        const didWork = await this.tick();
        if (!didWork) await sleep(this.config.pollIntervalMs);
      } catch (error) {
        this.logger.stageFinallyFailed({
          videoId: "unknown",
          stage: "unknown",
          reason: error instanceof Error ? error.message : String(error),
        });
        await sleep(this.config.pollIntervalMs);
      }
    }
    this.stopped = true;
  }

  private async runStage(videoId: string, stage: "validate" | "transcribe" | "summarize", attempt: number): Promise<void> {
    this.logger.stageStarted({ videoId, stage, attempt });
    try {
      if (stage === "validate") {
        const out = await this.validate.execute({ videoId, workerId: this.config.workerId });
        if (out.status === "failed") {
          this.logger.stageFinallyFailed({ videoId, stage, reason: out.failureReason ?? "unknown" });
        } else {
          this.logger.stageSucceeded({ videoId, stage, attempt });
        }
      } else if (stage === "transcribe") {
        const out = await this.transcribe.execute({ videoId, workerId: this.config.workerId });
        if (out.status === "failed") {
          this.logger.stageFinallyFailed({ videoId, stage, reason: out.failureReason ?? "unknown" });
        } else if (out.status === "transcribing") {
          this.logger.stageRetryScheduled({
            videoId,
            stage,
            attempt: out.attempt,
            nextAttemptAt: out.nextAttemptAt ?? "",
            reason: "transient failure",
          });
        } else {
          this.logger.stageSucceeded({ videoId, stage, attempt });
        }
      } else {
        const out = await this.summarize.execute({ videoId, workerId: this.config.workerId });
        if (out.status === "failed") {
          this.logger.stageFinallyFailed({ videoId, stage, reason: out.failureReason ?? "unknown" });
        } else if (out.status === "summarizing") {
          this.logger.stageRetryScheduled({
            videoId,
            stage,
            attempt: out.attempt,
            nextAttemptAt: out.nextAttemptAt ?? "",
            reason: "transient failure",
          });
        } else {
          this.logger.stageSucceeded({ videoId, stage, attempt });
        }
      }
    } finally {
      await this.videos.releaseLease(VideoId.from(videoId));
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
