import type { Clock } from "@/domain/video/clock.gateway";
import {
  SummaryGenerationFailedError,
  VideoNotFoundError,
} from "@/domain/video/errors";
import { MalformedSummaryResponseError } from "@/domain/video-summary/errors";
import { RetryPolicy } from "@/domain/video/retry-policy.vo";
import type { SummaryGateway } from "@/domain/video/summary.gateway";
import type { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import { ProcessingAttempt } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import { VideoSummary } from "@/domain/video-summary/video-summary.entity";
import type { VideoSummaryRepository } from "@/domain/video-summary/video-summary.repository";
import type {
  RunSummarizeStageInput,
  RunSummarizeStageOutput,
} from "./run-summarize-stage.dto";

const FINAL_FAILURE_REASON = "Summary generation failed";

export class RunSummarizeStageUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly transcriptions: TranscriptionRepository,
    private readonly summaries: VideoSummaryRepository,
    private readonly attempts: ProcessingAttemptRepository,
    private readonly summarizer: SummaryGateway,
    private readonly clock: Clock,
    private readonly retryPolicy: RetryPolicy = RetryPolicy.create(),
  ) {}

  async execute(input: RunSummarizeStageInput): Promise<RunSummarizeStageOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video) throw new VideoNotFoundError(input.videoId);

    const transcription = await this.transcriptions.findByVideoId(video.id);
    if (!transcription) {
      throw new SummaryGenerationFailedError("transcription missing for summarize stage");
    }

    const startedAt = this.clock.now();
    const transcriptionText = transcription.segments.map((segment) => segment.text).join(" ");
    const result = await this.runOnce(video, transcriptionText);
    const endedAt = this.clock.now();

    if (result.kind === "ok") {
      await this.summaries.replaceForVideo(
        VideoSummary.create({
          videoId: video.id,
          overview: result.overview,
          keyTopics: result.keyTopics,
        }),
      );
      video.recordSummary(endedAt);
      video.markReady(endedAt);
      await this.videos.save(video);
      await this.appendAttempt(video, "succeeded", null, startedAt, endedAt);
      return {
        videoId: video.id,
        status: "ready",
        failureReason: null,
        attempt: 0,
        nextAttemptAt: null,
      };
    }

    return this.handleFailure(video, result.reason, startedAt, endedAt);
  }

  private async runOnce(
    video: Video,
    transcriptionText: string,
  ): Promise<
    { kind: "ok"; overview: string; keyTopics: string[] } | { kind: "fail"; reason: string }
  > {
    try {
      const result = await this.summarizer.summarize({
        transcriptionText,
        videoId: video.id,
      });
      return { kind: "ok", overview: result.overview, keyTopics: result.keyTopics };
    } catch (error) {
      if (error instanceof SummaryGenerationFailedError) {
        return { kind: "fail", reason: error.message };
      }
      if (error instanceof MalformedSummaryResponseError) {
        return { kind: "fail", reason: error.message };
      }
      throw error;
    }
  }

  private async handleFailure(
    video: Video,
    reason: string,
    startedAt: Date,
    endedAt: Date,
  ): Promise<RunSummarizeStageOutput> {
    const wasAtBudgetEdge = video.currentAttempt >= this.retryPolicy.maxAttempts;
    video.recordAttemptFailure(reason, endedAt);
    if (wasAtBudgetEdge) {
      video.markStageFinallyFailed(FINAL_FAILURE_REASON, endedAt);
      await this.videos.save(video);
      return {
        videoId: video.id,
        status: "failed",
        failureReason: FINAL_FAILURE_REASON,
        attempt: video.currentAttempt,
        nextAttemptAt: null,
      };
    }
    const next = this.retryPolicy.nextAttemptAt(endedAt, video.currentAttempt);
    video.scheduleRetry(next, endedAt);
    await this.videos.save(video);
    await this.appendAttempt(video, "transient_failed", reason, startedAt, endedAt);
    return {
      videoId: video.id,
      status: "summarizing",
      failureReason: null,
      attempt: video.currentAttempt,
      nextAttemptAt: next.toISOString(),
    };
  }

  private async appendAttempt(
    video: Video,
    outcome: "succeeded" | "failed" | "transient_failed",
    reason: string | null,
    startedAt: Date,
    endedAt: Date,
  ): Promise<void> {
    await this.attempts.append(
      ProcessingAttempt.create({
        videoId: video.id,
        stage: "summarize",
        attemptNumber: Math.max(1, video.currentAttempt) || 1,
        outcome,
        failureReason: reason,
        startedAt,
        endedAt,
      }),
    );
  }
}
