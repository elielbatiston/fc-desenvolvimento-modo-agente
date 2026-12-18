import { describe, expect, it } from "vitest";
import { Transcription } from "@/domain/transcription/transcription.entity";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { GetVideoTranscriptionUseCase } from "./get-video-transcription.usecase";

describe("GetVideoTranscriptionUseCase", () => {
  it("returns_segments_and_language_for_ready_video", async () => {
    const video = makeVideo({ userId: "user-1", status: "ready", stage: "done" });
    const tx = Transcription.create({
      videoId: video.id,
      detectedLanguage: "en",
      segments: [
        { startSeconds: 0, endSeconds: 1.5, text: "hello" },
        { startSeconds: 1.5, endSeconds: 3.0, text: "world" },
      ],
    });
    const transcriptions = new FakeTranscriptionRepository();
    await transcriptions.replaceForVideo(tx);
    const useCase = new GetVideoTranscriptionUseCase(new FakeVideoRepository([video]), transcriptions);

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("ready");
    expect(result.stage).toBeNull();
    expect(result.detectedLanguage).toBe("en");
    expect(result.segments).toEqual([
      { index: 0, startSeconds: 0, endSeconds: 1.5, text: "hello" },
      { index: 1, startSeconds: 1.5, endSeconds: 3.0, text: "world" },
    ]);
  });

  it("returns_empty_segments_with_current_stage_for_still_processing_video", async () => {
    const video = makeVideo({ userId: "user-1", status: "transcribing", stage: "transcribe" });
    const useCase = new GetVideoTranscriptionUseCase(
      new FakeVideoRepository([video]),
      new FakeTranscriptionRepository(),
    );

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("transcribing");
    expect(result.stage).toBe("transcribe");
    expect(result.detectedLanguage).toBeNull();
    expect(result.segments).toEqual([]);
  });

  it("returns_empty_segments_for_failed_video_when_no_transcription_persisted", async () => {
    const video = makeVideo({ userId: "user-1", status: "failed", stage: "transcribe" });
    const useCase = new GetVideoTranscriptionUseCase(
      new FakeVideoRepository([video]),
      new FakeTranscriptionRepository(),
    );

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("failed");
    expect(result.stage).toBe("transcribe");
    expect(result.detectedLanguage).toBeNull();
    expect(result.segments).toEqual([]);
  });

  it("returns_segments_for_failed_video_when_partial_success_kept_transcription", async () => {
    const video = makeVideo({ userId: "user-1", status: "failed", stage: "summarize" });
    const tx = Transcription.create({
      videoId: video.id,
      detectedLanguage: "pt",
      segments: [{ startSeconds: 0, endSeconds: 2, text: "ola" }],
    });
    const transcriptions = new FakeTranscriptionRepository();
    await transcriptions.replaceForVideo(tx);
    const useCase = new GetVideoTranscriptionUseCase(new FakeVideoRepository([video]), transcriptions);

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.status).toBe("failed");
    expect(result.stage).toBe("summarize");
    expect(result.detectedLanguage).toBe("pt");
    expect(result.segments).toEqual([{ index: 0, startSeconds: 0, endSeconds: 2, text: "ola" }]);
  });

  it("rejects_for_other_users_video_with_not_found", async () => {
    const video = makeVideo({ userId: "other-user", status: "ready", stage: "done" });
    const useCase = new GetVideoTranscriptionUseCase(
      new FakeVideoRepository([video]),
      new FakeTranscriptionRepository(),
    );

    await expect(useCase.execute({ actorId: "user-1", videoId: video.id })).rejects.toThrowError(
      VideoNotFoundError,
    );
  });

  it("rejects_for_unknown_video_with_not_found", async () => {
    const useCase = new GetVideoTranscriptionUseCase(
      new FakeVideoRepository([]),
      new FakeTranscriptionRepository(),
    );

    await expect(
      useCase.execute({ actorId: "user-1", videoId: VideoId.generate().value }),
    ).rejects.toThrowError(VideoNotFoundError);
  });
});

function makeVideo(input: { userId: string; status: "ready" | "transcribing" | "failed"; stage: "transcribe" | "summarize" | "done" }): Video {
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
    failureReason: input.status === "failed" ? "Some failure" : null,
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

class FakeTranscriptionRepository implements TranscriptionRepository {
  private readonly byVideoId = new Map<string, Transcription>();

  findByVideoId(videoId: string): Promise<Transcription | null> {
    return Promise.resolve(this.byVideoId.get(videoId) ?? null);
  }

  replaceForVideo(transcription: Transcription): Promise<void> {
    this.byVideoId.set(transcription.videoId, transcription);
    return Promise.resolve();
  }

  deleteByVideoId(videoId: string): Promise<void> {
    this.byVideoId.delete(videoId);
    return Promise.resolve();
  }
}
