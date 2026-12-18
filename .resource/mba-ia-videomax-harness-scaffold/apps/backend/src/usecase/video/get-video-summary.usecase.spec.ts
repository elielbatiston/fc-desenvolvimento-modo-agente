import { describe, expect, it } from "vitest";
import { VideoSummary } from "@/domain/video-summary/video-summary.entity";
import type { VideoSummaryRepository } from "@/domain/video-summary/video-summary.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { GetVideoSummaryUseCase } from "./get-video-summary.usecase";

describe("GetVideoSummaryUseCase", () => {
  it("returns_overview_and_key_topics_for_ready_video_with_summary", async () => {
    const video = makeVideo({ userId: "user-1", status: "ready", stage: "done" });
    const summary = VideoSummary.create({
      videoId: video.id,
      overview: "Week four covers attention.",
      keyTopics: ["Attention is matmul + softmax", "Q/K/V projections", "Parallelism advantage"],
    });
    const summaries = new FakeVideoSummaryRepository();
    await summaries.replaceForVideo(summary);
    const useCase = new GetVideoSummaryUseCase(new FakeVideoRepository([video]), summaries);

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("ready");
    expect(result.stage).toBeNull();
    expect(result.overview).toBe("Week four covers attention.");
    expect(result.keyTopics).toEqual([
      "Attention is matmul + softmax",
      "Q/K/V projections",
      "Parallelism advantage",
    ]);
    expect(result.failureReason).toBeNull();
  });

  it("returns_empty_payload_with_current_stage_for_still_processing_video", async () => {
    const video = makeVideo({ userId: "user-1", status: "summarizing", stage: "summarize" });
    const useCase = new GetVideoSummaryUseCase(
      new FakeVideoRepository([video]),
      new FakeVideoSummaryRepository(),
    );

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("summarizing");
    expect(result.stage).toBe("summarize");
    expect(result.overview).toBeNull();
    expect(result.keyTopics).toEqual([]);
    expect(result.failureReason).toBeNull();
  });

  it("returns_failure_reason_when_summarize_stage_failed_permanently", async () => {
    const video = makeVideo({
      userId: "user-1",
      status: "failed",
      stage: "summarize",
      failureReason: "Summary generation failed",
    });
    const useCase = new GetVideoSummaryUseCase(
      new FakeVideoRepository([video]),
      new FakeVideoSummaryRepository(),
    );

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("failed");
    expect(result.stage).toBe("summarize");
    expect(result.overview).toBeNull();
    expect(result.keyTopics).toEqual([]);
    expect(result.failureReason).toBe("Summary generation failed");
  });

  it("throws_video_not_found_when_owner_mismatches", async () => {
    const video = makeVideo({ userId: "other-user", status: "ready", stage: "done" });
    const useCase = new GetVideoSummaryUseCase(
      new FakeVideoRepository([video]),
      new FakeVideoSummaryRepository(),
    );

    await expect(
      useCase.execute({ actorId: "user-1", videoId: video.id }),
    ).rejects.toThrowError(VideoNotFoundError);
  });

  it("throws_video_not_found_when_video_unknown", async () => {
    const useCase = new GetVideoSummaryUseCase(
      new FakeVideoRepository([]),
      new FakeVideoSummaryRepository(),
    );

    await expect(
      useCase.execute({ actorId: "user-1", videoId: VideoId.generate().value }),
    ).rejects.toThrowError(VideoNotFoundError);
  });
});

function makeVideo(input: {
  userId: string;
  status: "ready" | "summarizing" | "failed";
  stage: "summarize" | "done" | "transcribe";
  failureReason?: string;
}): Video {
  const base = Video.create({
    userId: input.userId,
    originalFilename: "sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/original.mp4",
  });
  return Video.restore({
    id: base.id,
    userId: base.userId,
    originalFilename: base.originalFilename,
    title: base.title,
    description: base.description,
    fileSizeBytes: base.fileSizeBytes,
    durationSeconds: base.durationSeconds,
    containerFormat: base.containerFormat,
    storagePath: base.storagePath,
    thumbnailPath: base.thumbnailPath,
    thumbnailState: base.thumbnailState,
    status: input.status,
    failureReason: input.failureReason ?? (input.status === "failed" ? "Some failure" : null),
    uploadedAt: base.uploadedAt,
    updatedAt: base.updatedAt,
    currentStage: input.stage,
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

class FakeVideoSummaryRepository implements VideoSummaryRepository {
  private readonly byVideoId = new Map<string, VideoSummary>();

  findByVideoId(videoId: string): Promise<VideoSummary | null> {
    return Promise.resolve(this.byVideoId.get(videoId) ?? null);
  }

  replaceForVideo(summary: VideoSummary): Promise<void> {
    this.byVideoId.set(summary.videoId, summary);
    return Promise.resolve();
  }

  deleteByVideoId(videoId: string): Promise<void> {
    this.byVideoId.delete(videoId);
    return Promise.resolve();
  }
}
