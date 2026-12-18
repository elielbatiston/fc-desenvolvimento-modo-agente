import type { AudioExtractionGateway } from "@/domain/video/audio-extraction.gateway";
import type { Clock } from "@/domain/video/clock.gateway";
import {
  AudioExtractionFailedError,
  TranscriptionServiceUnavailableError,
  VideoNotFoundError,
} from "@/domain/video/errors";
import { RetryPolicy } from "@/domain/video/retry-policy.vo";
import type { TranscriptionGateway } from "@/domain/video/transcription.gateway";
import type { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import { ProcessingAttempt } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import { Transcription } from "@/domain/transcription/transcription.entity";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import type {
  RunTranscribeStageInput,
  RunTranscribeStageOutput,
} from "./run-transcribe-stage.dto";

const FINAL_FAILURE_REASON = "Transcription service unavailable";

export class RunTranscribeStageUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly transcriptions: TranscriptionRepository,
    private readonly attempts: ProcessingAttemptRepository,
    private readonly audio: AudioExtractionGateway,
    private readonly transcriber: TranscriptionGateway,
    private readonly clock: Clock,
    private readonly retryPolicy: RetryPolicy = RetryPolicy.create(),
  ) {}

  async execute(input: RunTranscribeStageInput): Promise<RunTranscribeStageOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video) throw new VideoNotFoundError(input.videoId);

    const startedAt = this.clock.now();
    const result = await this.runOnce(video);
    const endedAt = this.clock.now();

    if (result.kind === "ok") {
      await this.transcriptions.replaceForVideo(
        Transcription.create({
          videoId: video.id,
          detectedLanguage: result.language,
          segments: result.segments,
        }),
      );
      video.recordTranscription(result.language, endedAt);
      video.beginStage("summarize", endedAt);
      await this.videos.save(video);
      await this.appendAttempt(video, "succeeded", null, startedAt, endedAt);
      return {
        videoId: video.id,
        status: "summarizing",
        failureReason: null,
        attempt: video.currentAttempt,
        nextAttemptAt: video.nextAttemptAt?.toISOString() ?? null,
      };
    }

    return this.handleFailure(video, result.reason, startedAt, endedAt);
  }

  private async runOnce(video: Video): Promise<
    | { kind: "ok"; segments: { startSeconds: number; endSeconds: number; text: string }[]; language: string | null }
    | { kind: "fail"; reason: string }
  > {
    let audioPath: string | null = null;
    try {
      const extracted = await this.audio.extract({
        videoId: video.id,
        storagePath: video.storagePath,
      });
      audioPath = extracted.audioPath;
      const result = await this.transcriber.transcribe({
        audioPath,
        videoId: video.id,
      });
      return { kind: "ok", segments: result.segments, language: result.language };
    } catch (error) {
      if (error instanceof TranscriptionServiceUnavailableError) {
        return { kind: "fail", reason: error.message };
      }
      if (error instanceof AudioExtractionFailedError) {
        return { kind: "fail", reason: error.message };
      }
      throw error;
    } finally {
      if (audioPath !== null) await this.audio.cleanup(audioPath);
    }
  }

  private async handleFailure(
    video: Video,
    reason: string,
    startedAt: Date,
    endedAt: Date,
  ): Promise<RunTranscribeStageOutput> {
    const wasAtBudgetEdge = video.currentAttempt >= this.retryPolicy.maxAttempts;
    video.recordAttemptFailure(reason, endedAt);
    if (wasAtBudgetEdge) {
      video.markStageFinallyFailed(FINAL_FAILURE_REASON, endedAt);
      await this.videos.save(video);
      await this.transcriptions.deleteByVideoId(video.id);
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
      status: "transcribing",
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
        stage: "transcribe",
        attemptNumber: Math.max(1, video.currentAttempt) || 1,
        outcome,
        failureReason: reason,
        startedAt,
        endedAt,
      }),
    );
  }
}
