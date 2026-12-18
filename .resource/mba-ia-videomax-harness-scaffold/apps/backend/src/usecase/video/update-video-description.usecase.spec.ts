import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { UpdateVideoDescriptionUseCase } from "./update-video-description.usecase";

describe("UpdateVideoDescriptionUseCase", () => {
  it("updates_description_for_owned_video", async () => {
    const videos = new FakeVideoRepository([makeReadyVideo({ id: videoId, userId: "user-1" })]);
    const useCase = new UpdateVideoDescriptionUseCase(videos);

    const output = await useCase.execute({
      actorId: "user-1",
      videoId,
      description: "Notes for next week.",
    });

    expect(output.video.description).toBe("Notes for next week.");
    expect((await videos.findByOwner("user-1"))[0]?.description).toBe("Notes for next week.");
  });

  it("returns_not_found_when_actor_does_not_own_video", async () => {
    const videos = new FakeVideoRepository([makeReadyVideo({ id: videoId, userId: "other-user" })]);
    const useCase = new UpdateVideoDescriptionUseCase(videos);

    await expect(
      useCase.execute({ actorId: "user-1", videoId, description: "Nope" }),
    ).rejects.toMatchObject({ code: "video_not_found" });
  });

  it("rejects_description_above_two_thousand", async () => {
    const videos = new FakeVideoRepository([makeReadyVideo({ id: videoId, userId: "user-1" })]);
    const useCase = new UpdateVideoDescriptionUseCase(videos);

    await expect(
      useCase.execute({ actorId: "user-1", videoId, description: "a".repeat(2001) }),
    ).rejects.toMatchObject({ code: "video_description_too_long" });
  });
});

const videoId = "660e8400-e29b-41d4-a716-446655440002";

function makeReadyVideo(input: { id: string; userId: string }): Video {
  return Video.restore({
    id: input.id,
    userId: input.userId,
    originalFilename: "Lecture.mp4",
    title: "Lecture",
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    storagePath: "/storage/original.mp4",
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
