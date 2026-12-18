import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";

type AnyInput = Record<string, unknown>;

type AnyPrisma = {
  user: { upsert: (input: AnyInput) => Promise<unknown> };
  session: {
    create: (input: AnyInput) => Promise<unknown>;
    deleteMany: (input: AnyInput) => Promise<unknown>;
  };
  video: {
    deleteMany: (input: AnyInput) => Promise<unknown>;
    create: (input: AnyInput) => Promise<unknown>;
    update: (input: AnyInput) => Promise<unknown>;
  };
  transcription: {
    deleteMany: (input: AnyInput) => Promise<unknown>;
    create: (input: AnyInput) => Promise<unknown>;
  };
  videoSummary: { deleteMany: (input: AnyInput) => Promise<unknown> };
  processingAttempt: { deleteMany: (input: AnyInput) => Promise<unknown> };
  $disconnect(): Promise<void>;
};

const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const PLAYER_USER_ID = "92000000-0000-4000-8000-000000000001";
const OTHER_PLAYER_USER_ID = "92000000-0000-4000-8000-000000000002";
const SESSION_ID_PRIMARY = "92000000-0000-4000-8000-000000000101";
const SESSION_TOKEN = "video-player-contract-session-token";

const READY_VIDEO_ID = "92000000-0000-4000-8000-000000001001";
const PROCESSING_VIDEO_ID = "92000000-0000-4000-8000-000000001002";
const FAILED_NO_TX_VIDEO_ID = "92000000-0000-4000-8000-000000001003";
const FAILED_WITH_TX_VIDEO_ID = "92000000-0000-4000-8000-000000001004";
const FOREIGN_VIDEO_ID = "92000000-0000-4000-8000-000000001005";
const SILENT_READY_VIDEO_ID = "92000000-0000-4000-8000-000000001006";

const TX_READY_ID = "92000000-0000-4000-8000-000000002001";
const TX_PARTIAL_ID = "92000000-0000-4000-8000-000000002002";
const TX_FOREIGN_ID = "92000000-0000-4000-8000-000000002003";

const repoRoot = resolve("../..");
const STORAGE_ROOT = resolve(process.env["VIDEO_STORAGE_ROOT"] ?? "storage/videos");
const SAMPLE_FIXTURE = resolve(
  repoRoot,
  "tests/fixtures/video-player-transcription-panel/sample-ready.mp4",
);
const SEGMENTS_FIXTURE = resolve(
  repoRoot,
  "tests/fixtures/video-player-transcription-panel/transcription-segments.json",
);

type RawSegment = { start: number; end: number; text: string };
type WhisperFixture = { language: string; segments: RawSegment[] };

async function main(): Promise<void> {
  const PrismaModule = await import("@prisma/client");
  const PrismaClientCtor = (PrismaModule as unknown as { PrismaClient: new () => AnyPrisma })
    .PrismaClient;
  const prisma: AnyPrisma = new PrismaClientCtor();

  const fixture = await loadSegmentsFixture();
  const sampleSize = (await stat(SAMPLE_FIXTURE)).size;

  const userIds = [PLAYER_USER_ID, OTHER_PLAYER_USER_ID];
  await prisma.processingAttempt.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.videoSummary.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.transcription.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(prisma, PLAYER_USER_ID, "Player User", "player@example.com");
  await upsertUser(prisma, OTHER_PLAYER_USER_ID, "Other Player", "other-player@example.com");

  await prisma.session.create({
    data: {
      id: SESSION_ID_PRIMARY,
      userId: PLAYER_USER_ID,
      tokenHash: hashToken(SESSION_TOKEN),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });

  const readyStorage = await placeFixture(PLAYER_USER_ID, READY_VIDEO_ID);
  await createVideo(prisma, {
    id: READY_VIDEO_ID,
    userId: PLAYER_USER_ID,
    title: "Sample Ready Video",
    status: "ready",
    currentStage: "done",
    storagePath: readyStorage,
    detectedLanguage: fixture.language,
    fileSizeBytes: sampleSize,
  });
  await prisma.transcription.create({
    data: {
      id: TX_READY_ID,
      videoId: READY_VIDEO_ID,
      detectedLanguage: fixture.language,
      segments: { create: buildSegmentRecords(fixture.segments, "92000000-0000-4000-8000-000000003") },
    },
  });

  const processingStorage = await placeFixture(PLAYER_USER_ID, PROCESSING_VIDEO_ID);
  await createVideo(prisma, {
    id: PROCESSING_VIDEO_ID,
    userId: PLAYER_USER_ID,
    title: "Still Processing Video",
    status: "transcribing",
    currentStage: "transcribe",
    storagePath: processingStorage,
    detectedLanguage: null,
    fileSizeBytes: sampleSize,
  });

  const failedNoTxStorage = await placeFixture(PLAYER_USER_ID, FAILED_NO_TX_VIDEO_ID);
  await createVideo(prisma, {
    id: FAILED_NO_TX_VIDEO_ID,
    userId: PLAYER_USER_ID,
    title: "Failed Without Transcription",
    status: "failed",
    currentStage: "transcribe",
    storagePath: failedNoTxStorage,
    detectedLanguage: null,
    fileSizeBytes: sampleSize,
    failureReason: "Transcription service unavailable",
  });

  const failedWithTxStorage = await placeFixture(PLAYER_USER_ID, FAILED_WITH_TX_VIDEO_ID);
  await createVideo(prisma, {
    id: FAILED_WITH_TX_VIDEO_ID,
    userId: PLAYER_USER_ID,
    title: "Failed With Partial Transcription",
    status: "failed",
    currentStage: "summarize",
    storagePath: failedWithTxStorage,
    detectedLanguage: fixture.language,
    fileSizeBytes: sampleSize,
    failureReason: "Summary generation failed",
  });
  await prisma.transcription.create({
    data: {
      id: TX_PARTIAL_ID,
      videoId: FAILED_WITH_TX_VIDEO_ID,
      detectedLanguage: fixture.language,
      segments: { create: buildSegmentRecords(fixture.segments, "92000000-0000-4000-8000-000000004") },
    },
  });

  const foreignStorage = await placeFixture(OTHER_PLAYER_USER_ID, FOREIGN_VIDEO_ID);
  await createVideo(prisma, {
    id: FOREIGN_VIDEO_ID,
    userId: OTHER_PLAYER_USER_ID,
    title: "Foreign Video",
    status: "ready",
    currentStage: "done",
    storagePath: foreignStorage,
    detectedLanguage: fixture.language,
    fileSizeBytes: sampleSize,
  });
  await prisma.transcription.create({
    data: {
      id: TX_FOREIGN_ID,
      videoId: FOREIGN_VIDEO_ID,
      detectedLanguage: fixture.language,
      segments: { create: buildSegmentRecords(fixture.segments, "92000000-0000-4000-8000-000000005") },
    },
  });

  const silentStorage = await placeFixture(PLAYER_USER_ID, SILENT_READY_VIDEO_ID);
  await createVideo(prisma, {
    id: SILENT_READY_VIDEO_ID,
    userId: PLAYER_USER_ID,
    title: "Silent Ready Video",
    status: "ready",
    currentStage: "done",
    storagePath: silentStorage,
    detectedLanguage: null,
    fileSizeBytes: sampleSize,
  });

  console.log(
    JSON.stringify({
      playerUser: {
        email: "player@example.com",
        password: PASSWORD,
        cookie: `session_token=${SESSION_TOKEN}`,
      },
      otherPlayerUser: { email: "other-player@example.com", password: PASSWORD },
      videos: {
        ready: READY_VIDEO_ID,
        processing: PROCESSING_VIDEO_ID,
        failedNoTranscription: FAILED_NO_TX_VIDEO_ID,
        failedWithTranscription: FAILED_WITH_TX_VIDEO_ID,
        foreign: FOREIGN_VIDEO_ID,
        silentReady: SILENT_READY_VIDEO_ID,
      },
    }),
  );

  await prisma.$disconnect();
}

async function loadSegmentsFixture(): Promise<WhisperFixture> {
  const raw = await readFile(SEGMENTS_FIXTURE, "utf8");
  return JSON.parse(raw) as WhisperFixture;
}

function buildSegmentRecords(
  segments: RawSegment[],
  idPrefix: string,
): { id: string; segmentIndex: number; startSeconds: string; endSeconds: string; text: string }[] {
  return segments.map((segment, index) => ({
    id: `${idPrefix}${String(index + 1).padStart(3, "0")}`,
    segmentIndex: index,
    startSeconds: segment.start.toFixed(3),
    endSeconds: segment.end.toFixed(3),
    text: segment.text,
  }));
}

async function upsertUser(
  prisma: AnyPrisma,
  id: string,
  name: string,
  email: string,
): Promise<void> {
  await prisma.user.upsert({
    where: { email },
    create: {
      id,
      name,
      email,
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
    },
    update: {
      name,
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
      lastLoginAt: null,
    },
  });
}

type CreateVideoInput = {
  id: string;
  userId: string;
  title: string;
  status: "validating" | "transcribing" | "summarizing" | "ready" | "failed";
  currentStage: "validate" | "transcribe" | "summarize" | "done";
  storagePath: string;
  detectedLanguage: string | null;
  fileSizeBytes: number;
  failureReason?: string;
};

async function createVideo(prisma: AnyPrisma, input: CreateVideoInput): Promise<void> {
  await prisma.video.create({
    data: {
      id: input.id,
      userId: input.userId,
      originalFilename: `${input.title}.mp4`,
      title: input.title,
      description: "",
      fileSizeBytes: input.fileSizeBytes,
      durationSeconds: "18.000",
      containerFormat: "mp4",
      storagePath: input.storagePath,
      thumbnailState: "placeholder",
      status: input.status,
      failureReason: input.failureReason ?? null,
      uploadedAt: new Date(),
      updatedAt: new Date(),
      currentStage: input.currentStage,
      currentAttempt: input.status === "failed" ? 3 : 0,
      // Set nextAttemptAt to null for any non-validating, non-summarizing
      // status so the background worker pool will not claim these contract
      // videos. The contract requires the processing video to remain
      // observably "transcribing" during evaluation; allowing the worker to
      // pick it up would race against the contract.
      nextAttemptAt:
        input.status === "ready" || input.status === "failed" || input.status === "transcribing"
          ? null
          : new Date(),
      detectedLanguage: input.detectedLanguage,
    },
  });
}

async function placeFixture(userId: string, videoId: string): Promise<string> {
  const target = `${STORAGE_ROOT}/${userId}/${videoId}/original.mp4`;
  await mkdir(dirname(target), { recursive: true });
  await copyFile(SAMPLE_FIXTURE, target);
  return target;
}

function hashPassword(password: string): string {
  const salt = "f08playerseed000";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
