import type { VideoSummary } from "@/domain/video-summary/video-summary.entity";
import type { VideoSummaryRepository } from "@/domain/video-summary/video-summary.repository";

export class InMemoryVideoSummaryRepository implements VideoSummaryRepository {
  private readonly byVideoId = new Map<string, VideoSummary>();

  findByVideoId(videoId: string): Promise<VideoSummary | null> {
    return Promise.resolve(this.byVideoId.get(videoId) ?? null);
  }

  replaceForVideo(summary: VideoSummary): Promise<void> {
    this.byVideoId.set(summary.videoId, summary);
    return Promise.resolve();
  }

  deleteByVideoId(videoId: string): Promise<void> {
    this.byVideoId.delete(videoId);
    return Promise.resolve();
  }

  all(): VideoSummary[] {
    return [...this.byVideoId.values()];
  }
}
