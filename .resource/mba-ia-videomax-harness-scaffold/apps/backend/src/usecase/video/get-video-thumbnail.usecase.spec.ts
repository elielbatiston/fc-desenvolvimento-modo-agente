import { describe, expect, it } from "vitest";
import { VideoNotFoundError } from "@/domain/video/errors";
import type { ThumbnailFileGateway } from "@/domain/video/thumbnail-file.gateway";
import { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { GetVideoThumbnailUseCase } from "./get-video-thumbnail.usecase";

describe("GetVideoThumbnailUseCase", () => {
  it("returns_the_owned_thumbnail_path", async () => {
    const video = makeVideo({ userId: "user-1", thumbnailPath: "/storage/thumb.jpg" });
    const files = new FakeThumbnailFileGateway();
    const useCase = new GetVideoThumbnailUseCase(new FakeVideoRepository([video]), files);

    await expect(useCase.execute({ actorId: "user-1", videoId: video.id })).resolves.toEqual({
      bytes: Buffer.from("jpg"),
    });
    expect(files.lastRead).toEqual({ path: "/storage/thumb.jpg", videoId: video.id });
  });

  it("hides_videos_owned_by_other_users", async () => {
    const video = makeVideo({ userId: "user-2", thumbnailPath: "/storage/thumb.jpg" });
    const useCase = new GetVideoThumbnailUseCase(
      new FakeVideoRepository([video]),
      new FakeThumbnailFileGateway(),
    );

    await expect(useCase.execute({ actorId: "user-1", videoId: video.id })).rejects.toThrowError(
      VideoNotFoundError,
    );
  });

  it("requires_an_extracted_thumbnail", async () => {
    const video = makeVideo({ userId: "user-1", thumbnailPath: null });
    const useCase = new GetVideoThumbnailUseCase(
      new FakeVideoRepository([video]),
      new FakeThumbnailFileGateway(),
    );

    await expect(useCase.execute({ actorId: "user-1", videoId: video.id })).rejects.toThrowError(
      VideoNotFoundError,
    );
  });
});

function makeVideo(input: { userId: string; thumbnailPath: string | null }): Video {
  const video = Video.create({
    userId: input.userId,
    originalFilename: "sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/original.mp4",
  });
  if (input.thumbnailPath) video.recordThumbnail(input.thumbnailPath);
  return Video.restore({
    id: VideoId.generate().value,
    userId: video.userId,
    originalFilename: video.originalFilename,
    title: video.title,
    description: video.description,
    fileSizeBytes: video.fileSizeBytes,
    durationSeconds: video.durationSeconds,
    containerFormat: video.containerFormat,
    storagePath: video.storagePath,
    thumbnailPath: video.thumbnailPath,
    thumbnailState: video.thumbnailState,
    status: video.status,
    failureReason: video.failureReason,
    uploadedAt: video.uploadedAt,
    updatedAt: video.updatedAt,
  });
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(videos: Video[]) {
    for (const video of videos) this.videos.set(video.id, video);
  }

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(_userId: string): Promise<Video[]> {
    return Promise.resolve([]);
  }

  save(video: Video): Promise<void> {
    this.videos.set(video.id, video);
    return Promise.resolve();
  }

  delete(id: VideoId): Promise<boolean> {
    return Promise.resolve(this.videos.delete(id.value));
  }

  claimNextProcessable(_input: ClaimNextInput): Promise<Video | null> {
    return Promise.resolve(null);
  }

  findByLease(_workerId: string): Promise<Video[]> {
    return Promise.resolve([]);
  }

  findDueForRetry(_now: Date): Promise<Video[]> {
    return Promise.resolve([]);
  }

  releaseLease(_id: VideoId): Promise<void> {
    return Promise.resolve();
  }
}

class FakeThumbnailFileGateway implements ThumbnailFileGateway {
  lastRead: { path: string; videoId: string } | null = null;

  read(path: string, videoId: string): Promise<Uint8Array> {
    this.lastRead = { path, videoId };
    return Promise.resolve(Buffer.from("jpg"));
  }
}
