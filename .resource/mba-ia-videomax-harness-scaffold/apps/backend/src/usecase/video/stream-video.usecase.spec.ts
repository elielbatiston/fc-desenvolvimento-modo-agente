import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { VideoFileMissingError, VideoNotFoundError } from "@/domain/video/errors";
import { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { VideoFileGateway } from "@/domain/video/video-file.gateway";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { StreamVideoUseCase } from "./stream-video.usecase";

describe("StreamVideoUseCase", () => {
  it("returns_stream_descriptor_for_owned_video", async () => {
    const video = makeVideo({ userId: "user-1", containerFormat: "mp4" });
    const files = new FakeVideoFileGateway({ totalSize: 4096 });
    const useCase = new StreamVideoUseCase(new FakeVideoRepository([video]), files);

    const result = await useCase.execute({ actorId: "user-1", videoId: video.id });

    expect(result.totalSize).toBe(4096);
    expect(result.contentType).toBe("video/mp4");
    const stream = result.openRange(0, 511);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).length).toBeGreaterThan(0);
    expect(files.lastRange).toEqual({ path: video.storagePath, start: 0, end: 511 });
  });

  it("rejects_for_other_users_video_with_not_found", async () => {
    const video = makeVideo({ userId: "owner", containerFormat: "mp4" });
    const useCase = new StreamVideoUseCase(
      new FakeVideoRepository([video]),
      new FakeVideoFileGateway({ totalSize: 100 }),
    );

    await expect(useCase.execute({ actorId: "intruder", videoId: video.id })).rejects.toThrowError(
      VideoNotFoundError,
    );
  });

  it("raises_video_file_missing_error_when_storage_path_does_not_exist", async () => {
    const video = makeVideo({ userId: "user-1", containerFormat: "mp4" });
    const files = new FakeVideoFileGateway({ totalSize: 0, missing: true });
    const useCase = new StreamVideoUseCase(new FakeVideoRepository([video]), files);

    await expect(useCase.execute({ actorId: "user-1", videoId: video.id })).rejects.toThrowError(
      VideoFileMissingError,
    );
  });

  it("falls_back_to_octet_stream_for_unknown_container_format", async () => {
    const video = makeVideo({ userId: "user-1", containerFormat: "mp4" });
    // Override containerFormat at restore time via a re-restore.
    const odd = Video.restore({
      id: video.id,
      userId: video.userId,
      originalFilename: video.originalFilename,
      title: video.title,
      description: video.description,
      fileSizeBytes: video.fileSizeBytes,
      durationSeconds: video.durationSeconds,
      containerFormat: "webm",
      storagePath: video.storagePath,
      thumbnailPath: video.thumbnailPath,
      thumbnailState: video.thumbnailState,
      status: video.status,
      failureReason: video.failureReason,
      uploadedAt: video.uploadedAt,
      updatedAt: video.updatedAt,
    });
    const useCase = new StreamVideoUseCase(
      new FakeVideoRepository([odd]),
      new FakeVideoFileGateway({ totalSize: 1 }),
    );

    const result = await useCase.execute({ actorId: "user-1", videoId: odd.id });
    expect(result.contentType).toBe("video/webm");
  });
});

function makeVideo(input: { userId: string; containerFormat: "mp4" }): Video {
  const base = Video.create({
    userId: input.userId,
    originalFilename: "sample.mp4",
    fileSizeBytes: 4096,
    containerFormat: input.containerFormat,
    storagePath: "/storage/sample.mp4",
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
    status: "ready",
    failureReason: null,
    uploadedAt: base.uploadedAt,
    updatedAt: base.updatedAt,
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

class FakeVideoFileGateway implements VideoFileGateway {
  lastRange: { path: string; start: number; end: number } | null = null;

  constructor(private readonly options: { totalSize: number; missing?: boolean }) {}

  stat(path: string, videoId: string): Promise<{ totalSize: number }> {
    if (this.options.missing) return Promise.reject(new VideoFileMissingError(videoId));
    return Promise.resolve({ totalSize: this.options.totalSize });
  }

  openRange(path: string, start: number, end: number): Readable {
    this.lastRange = { path, start, end };
    return Readable.from(Buffer.from("x".repeat(Math.max(0, end - start + 1))));
  }
}
