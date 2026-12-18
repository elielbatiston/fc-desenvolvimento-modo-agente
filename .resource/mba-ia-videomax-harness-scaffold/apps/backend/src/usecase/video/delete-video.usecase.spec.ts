import { describe, expect, it } from "vitest";
import { Video, type ThumbnailState } from "@/domain/video/video.entity";
import type { VideoCleanupAlertGateway, VideoCleanupWarning } from "@/domain/video/video-cleanup-alert.gateway";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import type { VideoStorageGateway, StoreOriginalVideoInput, StoredOriginalVideo } from "@/domain/video/video-storage.gateway";
import { DeleteVideoUseCase } from "./delete-video.usecase";

describe("DeleteVideoUseCase", () => {
  it("removes_database_row_and_deletes_files", async () => {
    const videos = new FakeVideoRepository([
      makeReadyVideo({
        id: videoId,
        userId: "user-1",
        storagePath: "/storage/original.mp4",
        thumbnailPath: "/storage/thumb.jpg",
        thumbnailState: "ready",
      }),
    ]);
    const storage = new FakeVideoStorageGateway();
    const alerts = new FakeVideoCleanupAlertGateway();
    const useCase = new DeleteVideoUseCase(videos, storage, alerts);

    await useCase.execute({ actorId: "user-1", videoId });

    expect(await videos.findByOwner("user-1")).toEqual([]);
    expect(storage.discarded).toEqual(["/storage/original.mp4", "/storage/thumb.jpg"]);
    expect(alerts.warnings).toEqual([]);
  });

  it("succeeds_even_when_filesystem_cleanup_fails", async () => {
    const videos = new FakeVideoRepository([makeReadyVideo({ id: videoId, userId: "user-1" })]);
    const storage = new FakeVideoStorageGateway("cleanup unavailable");
    const alerts = new FakeVideoCleanupAlertGateway();
    const useCase = new DeleteVideoUseCase(videos, storage, alerts);

    await useCase.execute({ actorId: "user-1", videoId });

    expect(await videos.findByOwner("user-1")).toEqual([]);
    expect(alerts.warnings[0]?.videoId).toBe(videoId);
  });

  it("returns_not_found_when_video_already_deleted", async () => {
    const useCase = new DeleteVideoUseCase(
      new FakeVideoRepository(),
      new FakeVideoStorageGateway(),
      new FakeVideoCleanupAlertGateway(),
    );

    await expect(useCase.execute({ actorId: "user-1", videoId })).rejects.toMatchObject({
      code: "video_not_found",
    });
  });

  it("returns_not_found_when_actor_does_not_own_video", async () => {
    const videos = new FakeVideoRepository([makeReadyVideo({ id: videoId, userId: "other-user" })]);
    const useCase = new DeleteVideoUseCase(
      videos,
      new FakeVideoStorageGateway(),
      new FakeVideoCleanupAlertGateway(),
    );

    await expect(useCase.execute({ actorId: "user-1", videoId })).rejects.toMatchObject({
      code: "video_not_found",
    });
  });
});

const videoId = "660e8400-e29b-41d4-a716-446655440003";

function makeReadyVideo(input: {
  id: string;
  userId: string;
  storagePath?: string;
  thumbnailPath?: string | null;
  thumbnailState?: ThumbnailState;
}): Video {
  return Video.restore({
    id: input.id,
    userId: input.userId,
    originalFilename: "Lecture.mp4",
    title: "Lecture",
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    storagePath: input.storagePath ?? "/storage/original.mp4",
    thumbnailPath: input.thumbnailPath ?? null,
    thumbnailState: input.thumbnailState ?? "placeholder",
    status: "ready",
    failureReason: null,
    uploadedAt: new Date("2026-05-02T12:00:00.000Z"),
    updatedAt: new Date("2026-05-02T12:00:00.000Z"),
  });
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(initialVideos: Video[] = []) {
    for (const video of initialVideos) this.videos.set(video.id, video);
  }

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(userId: string): Promise<Video[]> {
    return Promise.resolve([...this.videos.values()].filter((video) => video.userId === userId));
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

class FakeVideoStorageGateway implements VideoStorageGateway {
  readonly discarded: string[] = [];

  constructor(private readonly failureMessage = "") {}

  storeOriginal(_input: StoreOriginalVideoInput): Promise<StoredOriginalVideo> {
    return Promise.resolve({ storagePath: "/storage/original.mp4", fileSizeBytes: 1024 });
  }

  discard(path: string): Promise<void> {
    this.discarded.push(path);
    if (this.failureMessage) return Promise.reject(new Error(this.failureMessage));
    return Promise.resolve();
  }
}

class FakeVideoCleanupAlertGateway implements VideoCleanupAlertGateway {
  readonly warnings: VideoCleanupWarning[] = [];

  warn(input: VideoCleanupWarning): void {
    this.warnings.push(input);
  }
}
