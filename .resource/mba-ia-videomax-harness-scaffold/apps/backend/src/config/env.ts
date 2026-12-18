import "dotenv/config";
import { resolve } from "node:path";
import { z } from "zod";

const schema = z.object({
  port: z.coerce.number().int().min(1).max(65535).default(4000),
  logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
  databaseUrl: z.string().url(),
  sessionCookieName: z.string().min(1).default("session_token"),
  sessionTtlDays: z.coerce.number().int().positive().default(30),
  nodeEnv: z.string().default("development"),
  webOrigin: z.string().url().default("http://localhost:3000"),
  videoStorageRoot: z.string().min(1).default(resolve("storage/videos")),
  videoPublicPath: z.string().min(1).default("/media"),
  f04CleanupFailureVideoId: z.string().default(""),
  maxVideoBytes: z.coerce.number().int().positive().default(2_147_483_648),
  maxVideoDurationSeconds: z.coerce.number().positive().default(7_200),
  ffmpegPath: z.string().min(1).default("ffmpeg"),
  ffprobePath: z.string().min(1).default("ffprobe"),
  openaiApiKey: z.string().default(""),
  whisperModel: z.string().min(1).default("whisper-1"),
  summaryModel: z.string().min(1).default("gpt-4.1-nano"),
  workerConcurrency: z.coerce.number().int().min(0).default(2),
  retryPollIntervalSeconds: z.coerce.number().int().positive().default(30),
  leaseTtlSeconds: z.coerce.number().int().positive().default(600),
  heartbeatIntervalSeconds: z.coerce.number().int().positive().default(60),
  audioExtractMaxMb: z.coerce.number().positive().default(25),
  openaiUseFake: z
    .enum(["0", "1", "true", "false"])
    .default("0")
    .transform((value) => value === "1" || value === "true"),
  pipelineFixturesRoot: z
    .string()
    .min(1)
    .default(resolve("../../tests/fixtures/background-processing-pipeline")),
  pipelineTestEndpoints: z
    .enum(["0", "1", "true", "false"])
    .default("0")
    .transform((value) => value === "1" || value === "true"),
  // F12 deterministic cleanup-failure override. When set, the admin filesystem
  // cleanup gateway throws on every path that contains this substring,
  // exercising the API-DELETE-06 partial-failure path. Off by default.
  adminCleanupFailurePathSubstring: z.string().optional(),
  // F06 test-only override that drives the `folderId` AND filter on the
  // library list endpoint without F05 being implemented. Format is
  // semicolon-separated `videoId=folderId` mappings (e.g.
  // `vid-1=folder-A;vid-2=folder-B`). When set, `GET /api/videos?folderId=...`
  // is interpreted against this synthetic mapping. Off by default.
  libraryFilterFolderOverride: z.string().optional(),
});

const parsed = schema.safeParse({
  port: process.env["PORT"],
  logLevel: process.env["LOG_LEVEL"],
  databaseUrl: process.env["DATABASE_URL"],
  sessionCookieName: process.env["SESSION_COOKIE_NAME"],
  sessionTtlDays: process.env["SESSION_TTL_DAYS"],
  nodeEnv: process.env["NODE_ENV"],
  webOrigin: process.env["WEB_ORIGIN"],
  videoStorageRoot: process.env["VIDEO_STORAGE_ROOT"],
  videoPublicPath: process.env["VIDEO_PUBLIC_PATH"],
  f04CleanupFailureVideoId: process.env["F04_CLEANUP_FAILURE_VIDEO_ID"],
  maxVideoBytes: process.env["MAX_VIDEO_BYTES"],
  maxVideoDurationSeconds: process.env["MAX_VIDEO_DURATION_SECONDS"],
  ffmpegPath: process.env["FFMPEG_PATH"],
  ffprobePath: process.env["FFPROBE_PATH"],
  openaiApiKey: process.env["OPENAI_API_KEY"],
  whisperModel: process.env["WHISPER_MODEL"],
  summaryModel: process.env["SUMMARY_MODEL"],
  workerConcurrency: process.env["WORKER_CONCURRENCY"],
  retryPollIntervalSeconds: process.env["RETRY_POLL_INTERVAL_SECONDS"],
  leaseTtlSeconds: process.env["LEASE_TTL_SECONDS"],
  heartbeatIntervalSeconds: process.env["HEARTBEAT_INTERVAL_SECONDS"],
  audioExtractMaxMb: process.env["AUDIO_EXTRACT_MAX_MB"],
  openaiUseFake: process.env["OPENAI_USE_FAKE"],
  pipelineFixturesRoot: process.env["PIPELINE_FIXTURES_ROOT"],
  pipelineTestEndpoints: process.env["PIPELINE_TEST_ENDPOINTS"],
  adminCleanupFailurePathSubstring: process.env["ADMIN_CLEANUP_FAILURE_PATH_SUBSTRING"],
  libraryFilterFolderOverride: process.env["LIBRARY_FILTER_FOLDER_OVERRIDE"],
});

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten());
  process.exit(1);
}

export const config = Object.freeze(parsed.data);
