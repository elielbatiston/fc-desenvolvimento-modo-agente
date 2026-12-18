import { VideoNotFoundError } from "@/domain/video/errors";
import type { VideoCleanupAlertGateway } from "@/domain/video/video-cleanup-alert.gateway";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { VideoStorageGateway } from "@/domain/video/video-storage.gateway";
import type { DeleteVideoInput } from "./delete-video.dto";

export class DeleteVideoUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly storage: VideoStorageGateway,
    private readonly alerts: VideoCleanupAlertGateway,
  ) {}

  async execute(input: DeleteVideoInput): Promise<void> {
    const id = VideoId.from(input.videoId);
    const video = await this.videos.findById(id);
    if (!video || video.userId !== input.actorId) throw new VideoNotFoundError(input.videoId);

    const paths = [video.storagePath, video.thumbnailPath].filter((path): path is string => Boolean(path));
    const deleted = await this.videos.delete(id);
    if (!deleted) throw new VideoNotFoundError(input.videoId);

    await this.cleanupArtifacts(video.id, paths);
  }

  private async cleanupArtifacts(videoId: string, paths: string[]): Promise<void> {
    try {
      await Promise.all(paths.map((path) => this.storage.discard(path)));
    } catch (error) {
      this.alerts.warn({
        videoId,
        paths,
        message: error instanceof Error ? error.message : "Unknown cleanup failure",
      });
    }
  }
}
