import { Video } from "@/domain/video/video.entity";
import { MediaProbeFailedError, VideoDurationTooLongError, VideoFileTooLargeError } from "@/domain/video/errors";
import type { MediaMetadataGateway } from "@/domain/video/media-metadata.gateway";
import type { ThumbnailGateway } from "@/domain/video/thumbnail.gateway";
import { VideoFormat } from "@/domain/video/video-format.vo";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { VideoStorageGateway } from "@/domain/video/video-storage.gateway";
import { toUploadVideoOutput, type UploadVideoInput, type UploadVideoOutput } from "./upload-video.dto";

type UploadVideoUseCaseConfig = {
  maxVideoBytes: number;
  maxDurationSeconds: number;
  publicMediaPath: string;
};

export class UploadVideoUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly storage: VideoStorageGateway,
    private readonly media: MediaMetadataGateway,
    private readonly thumbnails: ThumbnailGateway,
    private readonly config: UploadVideoUseCaseConfig,
  ) {}

  async execute(input: UploadVideoInput): Promise<UploadVideoOutput> {
    this.assertAllowedBeforeStorage(input);

    const videoId = VideoId.generate().value;
    const stored = await this.storage.storeOriginal({
      userId: input.actorId,
      videoId,
      originalFilename: input.originalFilename,
      content: input.content,
    });
    if (stored.fileSizeBytes > this.config.maxVideoBytes) {
      await this.storage.discard(stored.storagePath);
      throw new VideoFileTooLargeError();
    }

    const video = Video.create({
      userId: input.actorId,
      originalFilename: input.originalFilename,
      fileSizeBytes: stored.fileSizeBytes,
      containerFormat: VideoFormat.fromFilename(input.originalFilename).value,
      storagePath: stored.storagePath,
    });
    return this.finalizeStoredVideo(video, input.originalFilename);
  }

  private assertAllowedBeforeStorage(input: UploadVideoInput): void {
    VideoFormat.fromFilename(input.originalFilename);
    if (input.reportedSizeBytes !== null && input.reportedSizeBytes > this.config.maxVideoBytes) {
      throw new VideoFileTooLargeError();
    }
  }

  private async finalizeStoredVideo(
    video: Video,
    originalFilename: string,
  ): Promise<UploadVideoOutput> {
    const metadata = await this.probeOrPersistFailure(video, originalFilename);
    VideoFormat.create(metadata.containerFormat);
    if (metadata.durationSeconds > this.config.maxDurationSeconds) {
      video.markFailed("Videos must be at most 2 hours long");
      await this.videos.save(video);
      throw new VideoDurationTooLongError();
    }

    video.recordMediaMetadata(metadata);
    const thumbnail = await this.thumbnails.extract({
      storagePath: video.storagePath,
      videoId: video.id,
      durationSeconds: metadata.durationSeconds,
      originalFilename,
    });
    if (thumbnail.state === "ready") video.recordThumbnail(thumbnail.path);
    else video.keepPlaceholderThumbnail();

    await this.videos.save(video);
    return toUploadVideoOutput(video, this.config.publicMediaPath);
  }

  private async probeOrPersistFailure(video: Video, originalFilename: string) {
    try {
      return await this.media.probe({ storagePath: video.storagePath, originalFilename });
    } catch (error) {
      if (error instanceof MediaProbeFailedError) {
        video.markFailed(error.message);
        await this.videos.save(video);
      }
      throw error;
    }
  }
}
