import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoFileGateway } from "@/domain/video/video-file.gateway";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { StreamVideoInput, StreamVideoOutput } from "./stream-video.dto";

const CONTENT_TYPE_BY_FORMAT: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  webm: "video/webm",
  avi: "video/x-msvideo",
};

export class StreamVideoUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly videoFiles: VideoFileGateway,
  ) {}

  async execute(input: StreamVideoInput): Promise<StreamVideoOutput> {
    const id = VideoId.from(input.videoId);
    const video = await this.videos.findById(id);
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }
    const metadata = await this.videoFiles.stat(video.storagePath, video.id);
    return {
      totalSize: metadata.totalSize,
      contentType: CONTENT_TYPE_BY_FORMAT[video.containerFormat] ?? "application/octet-stream",
      openRange: (start, end) => this.videoFiles.openRange(video.storagePath, start, end),
    };
  }
}
