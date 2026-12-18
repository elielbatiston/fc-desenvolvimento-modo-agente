import { VideoNotFoundError } from "@/domain/video/errors";
import type { ThumbnailFileGateway } from "@/domain/video/thumbnail-file.gateway";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { GetVideoThumbnailInput, GetVideoThumbnailOutput } from "./get-video-thumbnail.dto";

export class GetVideoThumbnailUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly thumbnailFiles: ThumbnailFileGateway,
  ) {}

  async execute(input: GetVideoThumbnailInput): Promise<GetVideoThumbnailOutput> {
    const id = VideoId.from(input.videoId);
    const video = await this.videos.findById(id);
    if (!video || video.userId !== input.actorId || !video.thumbnailPath) {
      throw new VideoNotFoundError(input.videoId);
    }
    return { bytes: await this.thumbnailFiles.read(video.thumbnailPath, video.id) };
  }
}
