import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { RenameVideoUseCase } from "./rename-video.usecase";

describe("RenameVideoUseCase", () => {
  it("renames_video_owned_by_actor", async () => {
    const videos = new FakeVideoRepository([makeVideo({ userId: "user-1" })]);
    const useCase = new RenameVideoUseCase(videos);

    const output = await useCase.execute({ actorId: "user-1", videoId: videoId, title: "New Title" });

    expect(output.video.title).toBe("New Title");
    expect(videos.mustFind(videoId).title).toBe("New Title");
  });

  it("returns_not_found_when_actor_does_not_own_video", async () => {
    const videos = new FakeVideoRepository([makeVideo({ userId: "other-user" })]);
    const useCase = new RenameVideoUseCase(videos);

    await expect(useCase.execute({ actorId: "user-1", videoId, title: "New Title" })).rejects.toMatchObject({
      code: "video_not_found",
    });
  });

  it("rejects_empty_title", async () => {
    const videos = new FakeVideoRepository([makeVideo({ userId: "user-1" })]);
    const useCase = new RenameVideoUseCase(videos);

    await expect(useCase.execute({ actorId: "user-1", videoId, title: "   " })).rejects.toMatchObject({
      code: "invalid_video_title",
    });
  });
});

const videoId = "660e8400-e29b-41d4-a716-446655440001";

function makeVideo(input: { userId: string }): Video {
  return Video.restore({
    id: videoId,
    userId: input.userId,
    originalFilename: "Lecture.mp4",
    title: "Old Title",
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    storagePath: "/storage/video/original.mp4",
    thumbnailPath: null,
    thumbnailState: "placeholder",
    status: "ready",
    failureReason: null,
    uploadedAt: new Date("2026-05-02T12:00:00.000Z"),
    updatedAt: new Date("2026-05-02T12:00:00.000Z"),
  });
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(initialVideos: Video[]) {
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

  mustFind(id: string): Video {
    const video = this.videos.get(id);
    if (!video) throw new Error(`Missing test video ${id}`);
    return video;
  }
}
