import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { InMemoryAudioExtractionGateway } from "./in-memory-audio-extraction.gateway";
import type { InMemorySummaryGateway } from "./in-memory-summary.gateway";
import type { InMemoryTranscriptionGateway } from "./in-memory-transcription.gateway";

// Video IDs are kept in sync with apps/backend/scripts/seed-pipeline-contract.ts.
// Why: the in-memory gateways must be armed at backend boot so the contract's
// canonical fixtures drive transcribe/summarize for the seeded videos and the
// flaky/unreadable cases reach their declared failure paths.
const FRESH_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc11";
const UNREADABLE_AUDIO_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc13";
const FLAKY_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc14";
const FAILED_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc15";
const CRASH_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc17";

const PIPELINE_TARGETED_VIDEO_IDS = [
  FRESH_VIDEO_ID,
  FAILED_VIDEO_ID,
  CRASH_VIDEO_ID,
];

type WhisperFixture = {
  language: string | null;
  segments: { start: number; end: number; text: string }[];
};

type SummaryFixture = {
  overview: string;
  key_topics: string[];
};

export type PipelineFixturePaths = {
  whisperSegmentsPath: string;
  summaryResponsePath: string;
};

export type PipelineFixtureGateways = {
  audio: InMemoryAudioExtractionGateway;
  transcriber: InMemoryTranscriptionGateway;
  summarizer: InMemorySummaryGateway;
};

export async function armPipelineFakes(
  gateways: PipelineFixtureGateways,
  paths: PipelineFixturePaths,
): Promise<void> {
  const whisper = await readWhisperFixture(paths.whisperSegmentsPath);
  const summary = await readSummaryFixture(paths.summaryResponsePath);
  for (const videoId of PIPELINE_TARGETED_VIDEO_IDS) {
    gateways.transcriber.configure(
      videoId,
      whisper.segments.map((segment) => ({
        startSeconds: segment.start,
        endSeconds: segment.end,
        text: segment.text,
      })),
      whisper.language,
    );
    gateways.summarizer.configure(videoId, {
      overview: summary.overview,
      keyTopics: summary.key_topics,
    });
  }
  gateways.transcriber.failFor(FLAKY_VIDEO_ID);
  gateways.audio.failForVideo(UNREADABLE_AUDIO_VIDEO_ID);
}

export function pipelineFixturePathsFromRoot(root: string): PipelineFixturePaths {
  const base = resolve(root);
  return {
    whisperSegmentsPath: `${base}/whisper-segments.json`,
    summaryResponsePath: `${base}/summary-response.json`,
  };
}

async function readWhisperFixture(path: string): Promise<WhisperFixture> {
  const raw = await readFile(path, "utf-8");
  const parsed = JSON.parse(raw) as WhisperFixture;
  if (!Array.isArray(parsed.segments)) {
    throw new Error(`whisper fixture at ${path} missing segments array; got ${raw.slice(0, 80)}`);
  }
  return parsed;
}

async function readSummaryFixture(path: string): Promise<SummaryFixture> {
  const raw = await readFile(path, "utf-8");
  const parsed = JSON.parse(raw) as SummaryFixture;
  if (typeof parsed.overview !== "string" || !Array.isArray(parsed.key_topics)) {
    throw new Error(`summary fixture at ${path} missing overview/key_topics; got ${raw.slice(0, 80)}`);
  }
  return parsed;
}
