import { describe, expect, it } from "vitest";
import { DiskWriteFailedError, UnsupportedVideoFormatError, VideoDurationTooLongError, VideoFileTooLargeError } from "@/domain/video/errors";
import type { MediaMetadata, MediaMetadataGateway } from "@/domain/video/media-metadata.gateway";
import type { ThumbnailGateway, ThumbnailResult } from "@/domain/video/thumbnail.gateway";
import type { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { StoreOriginalVideoInput, StoredOriginalVideo, VideoStorageGateway } from "@/domain/video/video-storage.gateway";
import { UploadVideoUseCase } from "./upload-video.usecase";

describe("UploadVideoUseCase", () => {
  it("stores_file_and_persists_video_metadata", async () => {
    const videos = new FakeVideoRepository();
    const useCase = makeUseCase(videos);

    const output = await useCase.execute(makeInput("Lecture 05.mkv"));

    const [video] = videos.all();
    expect(video?.originalFilename).toBe("Lecture 05.mkv");
    expect(output.video.tags).toEqual([]);
    expect(output.video.folderId).toBeNull();
    expect(video?.durationSeconds).toBe(12.5);
    expect(video?.thumbnailState).toBe("ready");
    expect(output.video.title).toBe("Lecture 05");
  });

  it("rejects_file_above_two_gb_before_storage", async () => {
    const storage = new FakeVideoStorageGateway();
    const useCase = makeUseCase(new FakeVideoRepository(), storage);

    await expect(useCase.execute(makeInput("large.mp4", 2_147_483_649))).rejects.toThrow(
      VideoFileTooLargeError,
    );

    expect(storage.writes).toBe(0);
  });

  it("rejects_unsupported_format_before_storage", async () => {
    const storage = new FakeVideoStorageGateway();
    const useCase = makeUseCase(new FakeVideoRepository(), storage);

    await expect(useCase.execute(makeInput("sample.wmv"))).rejects.toThrow(UnsupportedVideoFormatError);

    expect(storage.writes).toBe(0);
  });

  it("marks_video_failed_for_duration_above_two_hours", async () => {
    const videos = new FakeVideoRepository();
    const media = new FakeMediaMetadataGateway({ durationSeconds: 7200.5, containerFormat: "mp4" });
    const useCase = makeUseCase(videos, new FakeVideoStorageGateway(), media);

    await expect(useCase.execute(makeInput("sample.mp4"))).rejects.toThrow(VideoDurationTooLongError);

    expect(videos.all()[0]?.status).toBe("failed");
    expect(videos.all()[0]?.failureReason).toBe("Videos must be at most 2 hours long");
  });

  it("uses_placeholder_thumbnail_when_extraction_fails", async () => {
    const videos = new FakeVideoRepository();
    const thumbnails = new FakeThumbnailGateway({ state: "placeholder", path: null });
    const useCase = makeUseCase(videos, new FakeVideoStorageGateway(), new FakeMediaMetadataGateway(), thumbnails);

    const output = await useCase.execute(makeInput("sample.mp4"));

    expect(output.video.thumbnailState).toBe("placeholder");
    expect(output.video.thumbnailUrl).toBeNull();
  });

  it("discards_partial_file_when_storage_fails", async () => {
    const storage = new FailingVideoStorageGateway();
    const useCase = makeUseCase(new FakeVideoRepository(), storage);

    await expect(useCase.execute(makeInput("sample.mp4"))).rejects.toThrow(DiskWriteFailedError);

    expect(storage.discarded).toEqual(["partial"]);
  });
});

function makeUseCase(
  videos: FakeVideoRepository,
  storage: VideoStorageGateway = new FakeVideoStorageGateway(),
  media: MediaMetadataGateway = new FakeMediaMetadataGateway(),
  thumbnails: ThumbnailGateway = new FakeThumbnailGateway(),
): UploadVideoUseCase {
  return new UploadVideoUseCase(videos, storage, media, thumbnails, {
    maxVideoBytes: 2_147_483_648,
    maxDurationSeconds: 7200,
    publicMediaPath: "/media",
  });
}

function makeInput(originalFilename: string, reportedSizeBytes = 1024) {
  return {
    actorId: "user-1",
    originalFilename,
    content: streamBytes("video"),
    reportedSizeBytes,
  };
}

async function* streamBytes(value: string): AsyncIterable<Uint8Array> {
  await Promise.resolve();
  yield Buffer.from(value);
}

class FakeVideoStorageGateway implements VideoStorageGateway {
  writes = 0;

  storeOriginal(input: StoreOriginalVideoInput): Promise<StoredOriginalVideo> {
    this.writes += 1;
    return Promise.resolve({
      storagePath: `/storage/${input.userId}/${input.videoId}/original.mp4`,
      fileSizeBytes: 1024,
    });
  }

  discard(): Promise<void> {
    return Promise.resolve();
  }
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(userId: string): Promise<Video[]> {
    return Promise.resolve(this.all().filter((video) => video.userId === userId));
  }

  save(video: Video): Promise<void> {
    this.videos.set(video.id, video);
    return Promise.resolve();
  }

  delete(id: VideoId): Promise<boolean> {
    return Promise.resolve(this.videos.delete(id.value));
  }

  claimNextProcessable(): Promise<Video | null> {
    return Promise.resolve(null);
  }

  findByLease(): Promise<Video[]> {
    return Promise.resolve([]);
  }

  findDueForRetry(): Promise<Video[]> {
    return Promise.resolve([]);
  }

  releaseLease(): Promise<void> {
    return Promise.resolve();
  }

  all(): Video[] {
    return [...this.videos.values()];
  }
}

class FailingVideoStorageGateway implements VideoStorageGateway {
  readonly discarded: string[] = [];

  async storeOriginal(): Promise<StoredOriginalVideo> {
    await this.discard("partial");
    throw new DiskWriteFailedError();
  }

  discard(path: string): Promise<void> {
    this.discarded.push(path);
    return Promise.resolve();
  }
}

class FakeMediaMetadataGateway implements MediaMetadataGateway {
  constructor(private readonly metadata: MediaMetadata = { durationSeconds: 12.5, containerFormat: "mp4" }) {}

  probe(): Promise<MediaMetadata> {
    return Promise.resolve(this.metadata);
  }
}

class FakeThumbnailGateway implements ThumbnailGateway {
  constructor(private readonly result: ThumbnailResult = { state: "ready", path: "/thumbs/video.jpg" }) {}

  extract(): Promise<ThumbnailResult> {
    return Promise.resolve(this.result);
  }
}
