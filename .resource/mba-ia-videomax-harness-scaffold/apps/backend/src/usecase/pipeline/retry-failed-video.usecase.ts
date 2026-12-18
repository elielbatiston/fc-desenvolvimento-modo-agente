import type { Clock } from "@/domain/video/clock.gateway";
import { VideoNotFailedError, VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type {
  RetryFailedVideoInput,
  RetryFailedVideoOutput,
} from "./retry-failed-video.dto";

export class RetryFailedVideoUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: RetryFailedVideoInput): Promise<RetryFailedVideoOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }
    if (video.status !== "failed") {
      throw new VideoNotFailedError(input.videoId, video.status);
    }
    const now = this.clock.now();
    video.resetForUserRetry(now);
    await this.videos.save(video);
    return {
      status: video.status as "validating" | "transcribing" | "summarizing",
      stage: video.currentStage as "validate" | "transcribe" | "summarize",
      attempt: 0,
      nextAttemptAt: now.toISOString(),
      failureReason: null,
    };
  }
}
