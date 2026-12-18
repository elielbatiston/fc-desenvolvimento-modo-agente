import type { VideoSummaryRepository } from "@/domain/video-summary/video-summary.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { GetVideoSummaryInput, GetVideoSummaryOutput } from "./get-video-summary.dto";

export class GetVideoSummaryUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly summaries: VideoSummaryRepository,
  ) {}

  async execute(input: GetVideoSummaryInput): Promise<GetVideoSummaryOutput> {
    const id = VideoId.from(input.videoId);
    const video = await this.videos.findById(id);
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }
    const summary = await this.summaries.findByVideoId(video.id);
    return {
      status: video.status,
      stage: video.status === "ready" ? null : video.currentStage,
      overview: summary?.overview ?? null,
      keyTopics: summary?.keyTopics ?? [],
      failureReason: video.failureReason,
    };
  }
}
