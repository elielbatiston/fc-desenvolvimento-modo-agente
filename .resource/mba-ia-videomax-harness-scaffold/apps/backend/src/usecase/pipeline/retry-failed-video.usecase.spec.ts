import { describe, expect, it } from "vitest";
import { VideoNotFailedError, VideoNotFoundError } from "@/domain/video/errors";
import { Video } from "@/domain/video/video.entity";
import type { Clock } from "@/domain/video/clock.gateway";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import type { VideoId } from "@/domain/video/video-id.vo";
import { RetryFailedVideoUseCase } from "./retry-failed-video.usecase";

describe("RetryFailedVideoUseCase", () => {
  it("resets_failed_video_to_failed_stage_with_attempt_zero", async () => {
    const video = makeFailedTranscribeVideo("user-1");
    const videos = new FakeVideoRepository([video]);
    const clock = new FixedClock(new Date("2026-05-02T20:00:00Z"));
    const useCase = new RetryFailedVideoUseCase(videos, clock);

    const out = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(out.status).toBe("transcribing");
    expect(out.stage).toBe("transcribe");
    expect(out.attempt).toBe(0);
    expect(out.failureReason).toBeNull();
  });

  it("rejects_retry_on_non_failed_video", async () => {
    const video = Video.create({
      userId: "user-1",
      originalFilename: "Sample.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/sample.mp4",
    });
    const videos = new FakeVideoRepository([video]);
    const useCase = new RetryFailedVideoUseCase(videos, new FixedClock());

    await expect(
      useCase.execute({ actorId: "user-1", videoId: video.id }),
    ).rejects.toThrow(VideoNotFailedError);
  });

  it("rejects_retry_for_other_users_video_with_not_found", async () => {
    const video = makeFailedTranscribeVideo("user-1");
    const videos = new FakeVideoRepository([video]);
    const useCase = new RetryFailedVideoUseCase(videos, new FixedClock());

    await expect(
      useCase.execute({ actorId: "other-user", videoId: video.id }),
    ).rejects.toThrow(VideoNotFoundError);
  });
});

function makeFailedTranscribeVideo(userId: string): Video {
  const video = Video.create({
    userId,
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
  });
  video.beginStage("transcribe");
  video.recordAttemptFailure("e");
  video.recordAttemptFailure("e");
  video.recordAttemptFailure("e");
  video.markStageFinallyFailed("Transcription service unavailable");
  return video;
}

class FixedClock implements Clock {
  constructor(private readonly at: Date = new Date("2026-05-02T20:00:00Z")) {}

  now(): Date {
    return new Date(this.at);
  }
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(initial: Video[] = []) {
    for (const v of initial) this.videos.set(v.id, v);
  }

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(): Promise<Video[]> {
    return Promise.resolve([...this.videos.values()]);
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

  findByLease(): Promise<Video[]> {
    return Promise.resolve([]);
  }

  findDueForRetry(): Promise<Video[]> {
    return Promise.resolve([]);
  }

  releaseLease(): Promise<void> {
    return Promise.resolve();
  }
}
