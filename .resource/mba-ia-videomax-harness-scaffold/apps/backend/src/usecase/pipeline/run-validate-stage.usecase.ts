import {
  AudioExtractionFailedError,
  MediaProbeFailedError,
  VideoNotFoundError,
} from "@/domain/video/errors";
import type { AudioExtractionGateway } from "@/domain/video/audio-extraction.gateway";
import type { Clock } from "@/domain/video/clock.gateway";
import type { MediaMetadataGateway } from "@/domain/video/media-metadata.gateway";
import type { Video } from "@/domain/video/video.entity";
import type { VideoRepository } from "@/domain/video/video.repository";
import { VideoId } from "@/domain/video/video-id.vo";
import { ProcessingAttempt } from "@/domain/processing-attempt/processing-attempt.entity";
import type { AttemptOutcome } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import type {
  RunValidateStageInput,
  RunValidateStageOutput,
} from "./run-validate-stage.dto";

const MAX_DURATION_SECONDS = 7200;
const DURATION_TOO_LONG_REASON = "Videos must be at most 2 hours long";
const UNREADABLE_AUDIO_REASON = "Invalid or unreadable file";

export class RunValidateStageUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly attempts: ProcessingAttemptRepository,
    private readonly media: MediaMetadataGateway,
    private readonly audio: AudioExtractionGateway,
    private readonly clock: Clock,
  ) {}

  async execute(input: RunValidateStageInput): Promise<RunValidateStageOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video) throw new VideoNotFoundError(input.videoId);

    const startedAt = this.clock.now();
    const duration = await this.resolveDuration(video);
    if (duration === null) {
      await this.markFailed(video, UNREADABLE_AUDIO_REASON, startedAt);
      return { videoId: video.id, status: "failed", failureReason: UNREADABLE_AUDIO_REASON };
    }
    if (duration > MAX_DURATION_SECONDS) {
      await this.markFailed(video, DURATION_TOO_LONG_REASON, startedAt);
      return { videoId: video.id, status: "failed", failureReason: DURATION_TOO_LONG_REASON };
    }

    const extracted = await this.tryExtractAudio(video);
    if (!extracted) {
      await this.markFailed(video, UNREADABLE_AUDIO_REASON, startedAt);
      return { videoId: video.id, status: "failed", failureReason: UNREADABLE_AUDIO_REASON };
    }
    await this.audio.cleanup(extracted);

    const endedAt = this.clock.now();
    video.beginStage("transcribe", endedAt);
    await this.videos.save(video);
    await this.recordAttempt(video.id, "succeeded", null, startedAt, endedAt);
    return { videoId: video.id, status: "transcribing", failureReason: null };
  }

  private async resolveDuration(video: Video): Promise<number | null> {
    if (video.durationSeconds !== null) return video.durationSeconds;
    try {
      const metadata = await this.media.probe({
        storagePath: video.storagePath,
        originalFilename: video.originalFilename,
      });
      return metadata.durationSeconds;
    } catch (error) {
      if (error instanceof MediaProbeFailedError) return null;
      throw error;
    }
  }

  private async tryExtractAudio(video: Video): Promise<string | null> {
    try {
      const extracted = await this.audio.extract({
        videoId: video.id,
        storagePath: video.storagePath,
      });
      return extracted.audioPath;
    } catch (error) {
      if (error instanceof AudioExtractionFailedError || error instanceof MediaProbeFailedError) {
        return null;
      }
      throw error;
    }
  }

  private async markFailed(video: Video, reason: string, startedAt: Date): Promise<void> {
    const endedAt = this.clock.now();
    video.markFailed(reason, endedAt);
    await this.videos.save(video);
    await this.recordAttempt(video.id, "failed", reason, startedAt, endedAt);
  }

  private async recordAttempt(
    videoId: string,
    outcome: AttemptOutcome,
    reason: string | null,
    startedAt: Date,
    endedAt: Date,
  ): Promise<void> {
    await this.attempts.append(
      ProcessingAttempt.create({
        videoId,
        stage: "validate",
        attemptNumber: 1,
        outcome,
        failureReason: reason,
        startedAt,
        endedAt,
      }),
    );
  }
}
