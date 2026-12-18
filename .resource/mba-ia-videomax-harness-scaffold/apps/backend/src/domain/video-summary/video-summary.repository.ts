import type { VideoSummary } from "./video-summary.entity";

export interface VideoSummaryRepository {
  findByVideoId(videoId: string): Promise<VideoSummary | null>;
  replaceForVideo(summary: VideoSummary): Promise<void>;
  deleteByVideoId(videoId: string): Promise<void>;
}
