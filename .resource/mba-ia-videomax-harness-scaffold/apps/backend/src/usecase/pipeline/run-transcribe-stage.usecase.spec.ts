import { describe, expect, it } from "vitest";
import { TranscriptionServiceUnavailableError } from "@/domain/video/errors";
import type { AudioExtractionGateway } from "@/domain/video/audio-extraction.gateway";
import type { Clock } from "@/domain/video/clock.gateway";
import type { TranscriptionGateway, TranscriptionResult } from "@/domain/video/transcription.gateway";
import { Video } from "@/domain/video/video.entity";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { Transcription } from "@/domain/transcription/transcription.entity";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import type { ProcessingAttempt } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";
import { RunTranscribeStageUseCase } from "./run-transcribe-stage.usecase";

describe("RunTranscribeStageUseCase", () => {
  it("persists_transcription_segments_and_language", async () => {
    const harness = makeHarness();
    harness.transcriber.result = {
      segments: [
        { startSeconds: 0, endSeconds: 1.5, text: "hello" },
        { startSeconds: 1.5, endSeconds: 3, text: "world" },
      ],
      language: "en",
    };

    const out = await harness.useCase.execute({
      videoId: harness.video.id,
      workerId: "worker-1",
    });

    expect(out.status).toBe("summarizing");
    const tx = harness.transcriptions.all()[0];
    expect(tx?.detectedLanguage).toBe("en");
    expect(tx?.segments).toHaveLength(2);
  });

  it("schedules_retry_with_one_minute_backoff_on_first_failure", async () => {
    const harness = makeHarness();
    harness.transcriber.error = new TranscriptionServiceUnavailableError("timeout");
    harness.clock.set(new Date("2026-05-02T20:00:00.000Z"));

    const out = await harness.useCase.execute({
      videoId: harness.video.id,
      workerId: "worker-1",
    });

    expect(out.status).toBe("transcribing");
    expect(out.attempt).toBe(1);
    expect(out.nextAttemptAt).toBe(new Date("2026-05-02T20:01:00.000Z").toISOString());
  });

  it("schedules_retry_with_five_minute_backoff_on_second_failure", async () => {
    const harness = makeHarness({ initialAttempt: 1 });
    harness.transcriber.error = new TranscriptionServiceUnavailableError("timeout");
    harness.clock.set(new Date("2026-05-02T20:00:00.000Z"));

    const out = await harness.useCase.execute({
      videoId: harness.video.id,
      workerId: "worker-1",
    });

    expect(out.attempt).toBe(2);
    expect(out.nextAttemptAt).toBe(new Date("2026-05-02T20:05:00.000Z").toISOString());
  });

  it("schedules_retry_with_fifteen_minute_backoff_on_third_failure", async () => {
    const harness = makeHarness({ initialAttempt: 2 });
    harness.transcriber.error = new TranscriptionServiceUnavailableError("timeout");
    harness.clock.set(new Date("2026-05-02T20:00:00.000Z"));

    const out = await harness.useCase.execute({
      videoId: harness.video.id,
      workerId: "worker-1",
    });

    expect(out.attempt).toBe(3);
    expect(out.nextAttemptAt).toBe(new Date("2026-05-02T20:15:00.000Z").toISOString());
  });

  it("marks_failed_with_reason_after_third_attempt", async () => {
    const harness = makeHarness({ initialAttempt: 3 });
    harness.transcriber.error = new TranscriptionServiceUnavailableError("timeout");

    const out = await harness.useCase.execute({
      videoId: harness.video.id,
      workerId: "worker-1",
    });

    expect(out.status).toBe("failed");
    expect(out.failureReason).toBe("Transcription service unavailable");
    expect(out.nextAttemptAt).toBeNull();
  });
});

type Harness = {
  useCase: RunTranscribeStageUseCase;
  videos: FakeVideoRepository;
  transcriptions: FakeTranscriptionRepository;
  attempts: FakeAttemptRepository;
  audio: FakeAudioExtractionGateway;
  transcriber: FakeTranscriptionGateway;
  clock: ManualClock;
  video: Video;
};

function makeHarness(opts: { initialAttempt?: number } = {}): Harness {
  const video = Video.create({
    userId: "user-1",
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
  });
  video.beginStage("transcribe");
  for (let i = 0; i < (opts.initialAttempt ?? 0); i += 1) {
    video.recordAttemptFailure("prev");
  }
  const videos = new FakeVideoRepository([video]);
  const transcriptions = new FakeTranscriptionRepository();
  const attempts = new FakeAttemptRepository();
  const audio = new FakeAudioExtractionGateway();
  const transcriber = new FakeTranscriptionGateway();
  const clock = new ManualClock();
  const useCase = new RunTranscribeStageUseCase(
    videos,
    transcriptions,
    attempts,
    audio,
    transcriber,
    clock,
  );
  return { useCase, videos, transcriptions, attempts, audio, transcriber, clock, video };
}

class FakeAudioExtractionGateway implements AudioExtractionGateway {
  extract(): Promise<{ audioPath: string; sizeBytes: number; durationSeconds: number }> {
    return Promise.resolve({ audioPath: "/tmp/audio.ogg", sizeBytes: 1024, durationSeconds: 12.5 });
  }

  cleanup(): Promise<void> {
    return Promise.resolve();
  }
}

class FakeTranscriptionGateway implements TranscriptionGateway {
  result: TranscriptionResult = { segments: [{ startSeconds: 0, endSeconds: 1, text: "x" }], language: "en" };
  error: Error | null = null;

  transcribe(): Promise<TranscriptionResult> {
    if (this.error) return Promise.reject(this.error);
    return Promise.resolve(this.result);
  }
}

class ManualClock implements Clock {
  private current: Date = new Date("2026-05-02T20:00:00.000Z");

  now(): Date {
    return new Date(this.current);
  }

  set(at: Date): void {
    this.current = new Date(at);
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

class FakeTranscriptionRepository implements TranscriptionRepository {
  private readonly byVideo = new Map<string, Transcription>();

  findByVideoId(videoId: string): Promise<Transcription | null> {
    return Promise.resolve(this.byVideo.get(videoId) ?? null);
  }

  replaceForVideo(transcription: Transcription): Promise<void> {
    this.byVideo.set(transcription.videoId, transcription);
    return Promise.resolve();
  }

  deleteByVideoId(videoId: string): Promise<void> {
    this.byVideo.delete(videoId);
    return Promise.resolve();
  }

  all(): Transcription[] {
    return [...this.byVideo.values()];
  }
}

class FakeAttemptRepository implements ProcessingAttemptRepository {
  private readonly attempts: ProcessingAttempt[] = [];

  append(attempt: ProcessingAttempt): Promise<void> {
    this.attempts.push(attempt);
    return Promise.resolve();
  }

  countForVideoStage(videoId: string, stage: ProcessingStageValue): Promise<number> {
    return Promise.resolve(this.attempts.filter((a) => a.videoId === videoId && a.stage === stage).length);
  }

  findByVideoId(videoId: string): Promise<ProcessingAttempt[]> {
    return Promise.resolve(this.attempts.filter((a) => a.videoId === videoId));
  }

  all(): ProcessingAttempt[] {
    return [...this.attempts];
  }
}
