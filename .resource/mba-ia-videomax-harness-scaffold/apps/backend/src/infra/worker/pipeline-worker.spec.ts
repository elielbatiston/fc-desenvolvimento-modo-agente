import { describe, expect, it } from "vitest";
import type { AudioExtractionGateway } from "@/domain/video/audio-extraction.gateway";
import type { MediaMetadata, MediaMetadataGateway } from "@/domain/video/media-metadata.gateway";
import type { SummaryGateway, SummaryResult } from "@/domain/video/summary.gateway";
import type { TranscriptionGateway, TranscriptionResult } from "@/domain/video/transcription.gateway";
import { Video } from "@/domain/video/video.entity";
import { InMemoryProcessingAttemptRepository } from "@/infra/repository/processing-attempt/processing-attempt.in-memory-repository";
import { InMemoryTranscriptionRepository } from "@/infra/repository/transcription/transcription.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryVideoSummaryRepository } from "@/infra/repository/video-summary/video-summary.in-memory-repository";
import { ClaimNextProcessableVideoUseCase } from "@/usecase/pipeline/claim-next-processable-video.usecase";
import { RunSummarizeStageUseCase } from "@/usecase/pipeline/run-summarize-stage.usecase";
import { RunTranscribeStageUseCase } from "@/usecase/pipeline/run-transcribe-stage.usecase";
import { RunValidateStageUseCase } from "@/usecase/pipeline/run-validate-stage.usecase";
import { ManualClock } from "./manual-clock";
import { PipelineLogger } from "./pipeline-logger";
import { PipelineWorker } from "./pipeline-worker";

describe("PipelineWorker", () => {
  it("runs_validate_then_transcribe_then_summarize_for_a_fresh_video", async () => {
    const harness = makeHarness();

    expect(await harness.worker.tick()).toBe(true);
    expect(harness.video.status).toBe("transcribing");
    expect(harness.video.leaseOwner).toBeNull();

    expect(await harness.worker.tick()).toBe(true);
    expect(harness.video.status).toBe("summarizing");
    expect(harness.transcriptions.all()).toHaveLength(1);

    expect(await harness.worker.tick()).toBe(true);
    expect(harness.video.status).toBe("ready");
    expect(harness.summaries.all()).toHaveLength(1);
    expect(harness.video.leaseOwner).toBeNull();
  });

  it("releases_lease_after_each_stage", async () => {
    const harness = makeHarness();
    await harness.worker.tick();
    expect(harness.video.leaseOwner).toBeNull();
  });

  it("returns_false_when_no_video_is_eligible", async () => {
    const harness = makeHarness({ withVideo: false });
    expect(await harness.worker.tick()).toBe(false);
  });
});

type Harness = {
  worker: PipelineWorker;
  videos: InMemoryVideoRepository;
  transcriptions: InMemoryTranscriptionRepository;
  summaries: InMemoryVideoSummaryRepository;
  attempts: InMemoryProcessingAttemptRepository;
  clock: ManualClock;
  video: Video;
};

function makeHarness(opts: { withVideo?: boolean } = {}): Harness {
  const uploadedAt = new Date("2026-05-02T19:59:00Z");
  const video = Video.create({
    userId: "user-1",
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
    uploadedAt,
  });
  video.recordMediaMetadata({ durationSeconds: 30, containerFormat: "mp4", at: uploadedAt });
  const videos = new InMemoryVideoRepository(opts.withVideo === false ? [] : [video]);
  const transcriptions = new InMemoryTranscriptionRepository();
  const summaries = new InMemoryVideoSummaryRepository();
  const attempts = new InMemoryProcessingAttemptRepository();
  const audio = new FakeAudio();
  const transcriber = new FakeTranscriber();
  const summarizer = new FakeSummarizer();
  const media = new FakeMedia();
  const clock = new ManualClock(new Date("2026-05-02T20:00:00Z"));

  const claimNext = new ClaimNextProcessableVideoUseCase(videos, clock);
  const validate = new RunValidateStageUseCase(videos, attempts, media, audio, clock);
  const transcribe = new RunTranscribeStageUseCase(videos, transcriptions, attempts, audio, transcriber, clock);
  const summarize = new RunSummarizeStageUseCase(videos, transcriptions, summaries, attempts, summarizer, clock);
  const logger = new PipelineLogger({ info: () => undefined, error: () => undefined });
  const worker = new PipelineWorker(
    { workerId: "worker-1", leaseTtlSeconds: 600, pollIntervalMs: 1000 },
    claimNext,
    validate,
    transcribe,
    summarize,
    videos,
    logger,
  );
  return { worker, videos, transcriptions, summaries, attempts, clock, video };
}

class FakeMedia implements MediaMetadataGateway {
  probe(): Promise<MediaMetadata> {
    return Promise.resolve({ durationSeconds: 30, containerFormat: "mp4" });
  }
}

class FakeAudio implements AudioExtractionGateway {
  extract(): Promise<{ audioPath: string; sizeBytes: number; durationSeconds: number }> {
    return Promise.resolve({ audioPath: "/tmp/audio.ogg", sizeBytes: 1024, durationSeconds: 30 });
  }

  cleanup(): Promise<void> {
    return Promise.resolve();
  }
}

class FakeTranscriber implements TranscriptionGateway {
  transcribe(): Promise<TranscriptionResult> {
    return Promise.resolve({
      segments: [{ startSeconds: 0, endSeconds: 1, text: "hello" }],
      language: "en",
    });
  }
}

class FakeSummarizer implements SummaryGateway {
  summarize(): Promise<SummaryResult> {
    return Promise.resolve({
      overview: "An overview.",
      keyTopics: ["topic1", "topic2"],
    });
  }
}
