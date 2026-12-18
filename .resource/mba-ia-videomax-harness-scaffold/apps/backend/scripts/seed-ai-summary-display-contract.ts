import "dotenv/config";
import { createHash, randomUUID, scryptSync } from "node:crypto";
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
  };
  transcription: {
    deleteMany: (input: AnyInput) => Promise<unknown>;
    create: (input: AnyInput) => Promise<unknown>;
  };
  videoSummary: {
    deleteMany: (input: AnyInput) => Promise<unknown>;
    create: (input: AnyInput) => Promise<unknown>;
  };
  processingAttempt: { deleteMany: (input: AnyInput) => Promise<unknown> };
  $disconnect(): Promise<void>;
};

const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const SUMMARY_USER_ID = "a1000000-0000-4000-8000-000000000001";
const OTHER_SUMMARY_USER_ID = "a1000000-0000-4000-8000-000000000002";
const SESSION_ID_PRIMARY = "a1000000-0000-4000-8000-000000000101";
const SESSION_TOKEN = "ai-summary-display-contract-session-token";

const READY_VIDEO_ID = "a1000000-0000-4000-8000-000000001001";
const PROCESSING_VIDEO_ID = "a1000000-0000-4000-8000-000000001002";
const FAILED_SUMMARY_VIDEO_ID = "a1000000-0000-4000-8000-000000001003";
const FAILED_NO_SUMMARY_VIDEO_ID = "a1000000-0000-4000-8000-000000001004";
const FOREIGN_VIDEO_ID = "a1000000-0000-4000-8000-000000001005";

const SUMMARY_ROW_READY_ID = "a1000000-0000-4000-8000-000000002001";
const SUMMARY_ROW_FOREIGN_ID = "a1000000-0000-4000-8000-000000002002";

const TX_READY_ID = "a1000000-0000-4000-8000-000000003001";
const TX_PROCESSING_ID = "a1000000-0000-4000-8000-000000003002";
const TX_FAILED_ID = "a1000000-0000-4000-8000-000000003003";
const TX_FOREIGN_ID = "a1000000-0000-4000-8000-000000003004";

const repoRoot = resolve("../..");
const STORAGE_ROOT = resolve(process.env["VIDEO_STORAGE_ROOT"] ?? "storage/videos");
const SAMPLE_FIXTURE = resolve(
  repoRoot,
  "tests/fixtures/video-player-transcription-panel/sample-ready.mp4",
);
const SUMMARY_FIXTURE = resolve(
  repoRoot,
  "tests/fixtures/ai-summary-display/summary-content.json",
);

type SummaryFixture = { overview: string; keyTopics: string[] };

async function main(): Promise<void> {
  const PrismaModule = await import("@prisma/client");
  const PrismaClientCtor = (PrismaModule as unknown as { PrismaClient: new () => AnyPrisma })
    .PrismaClient;
  const prisma: AnyPrisma = new PrismaClientCtor();

  const summaryFixture = await loadSummaryFixture();
  const sampleSize = (await stat(SAMPLE_FIXTURE)).size;

  const userIds = [SUMMARY_USER_ID, OTHER_SUMMARY_USER_ID];
  await prisma.processingAttempt.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.videoSummary.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.transcription.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(prisma, SUMMARY_USER_ID, "Summary User", "summary@example.com");
  await upsertUser(prisma, OTHER_SUMMARY_USER_ID, "Other Summary", "other-summary@example.com");

  await prisma.session.create({
    data: {
      id: SESSION_ID_PRIMARY,
      userId: SUMMARY_USER_ID,
      tokenHash: hashToken(SESSION_TOKEN),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });

  // ready-summary-video: owned by summary-user, ready, persisted summary + transcription.
  const readyStorage = await placeFixture(SUMMARY_USER_ID, READY_VIDEO_ID);
  await createVideo(prisma, {
    id: READY_VIDEO_ID,
    userId: SUMMARY_USER_ID,
    title: "Sample Ready Summary",
    status: "ready",
    currentStage: "done",
    storagePath: readyStorage,
    detectedLanguage: "en",
    fileSizeBytes: sampleSize,
  });
  await prisma.transcription.create({
    data: {
      id: TX_READY_ID,
      videoId: READY_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: randomUUID(),
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "ready summary transcription",
          },
        ],
      },
    },
  });
  await prisma.videoSummary.create({
    data: {
      id: SUMMARY_ROW_READY_ID,
      videoId: READY_VIDEO_ID,
      overview: summaryFixture.overview,
      keyTopics: summaryFixture.keyTopics,
    },
  });

  // processing-summary-video: status summarizing, no summary row.
  const processingStorage = await placeFixture(SUMMARY_USER_ID, PROCESSING_VIDEO_ID);
  await createVideo(prisma, {
    id: PROCESSING_VIDEO_ID,
    userId: SUMMARY_USER_ID,
    title: "Still Processing Summary",
    status: "summarizing",
    currentStage: "summarize",
    storagePath: processingStorage,
    detectedLanguage: "en",
    fileSizeBytes: sampleSize,
  });
  await prisma.transcription.create({
    data: {
      id: TX_PROCESSING_ID,
      videoId: PROCESSING_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: randomUUID(),
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "processing transcription",
          },
        ],
      },
    },
  });

  // failed-summary-video: status failed, current_stage summarize, with transcription, no summary row.
  const failedStorage = await placeFixture(SUMMARY_USER_ID, FAILED_SUMMARY_VIDEO_ID);
  await createVideo(prisma, {
    id: FAILED_SUMMARY_VIDEO_ID,
    userId: SUMMARY_USER_ID,
    title: "Failed Summary Generation",
    status: "failed",
    currentStage: "summarize",
    storagePath: failedStorage,
    detectedLanguage: "en",
    fileSizeBytes: sampleSize,
    failureReason: "Summary generation failed",
  });
  await prisma.transcription.create({
    data: {
      id: TX_FAILED_ID,
      videoId: FAILED_SUMMARY_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: randomUUID(),
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "failed-summary transcription",
          },
        ],
      },
    },
  });

  // failed-no-summary-video: failed at transcribe stage, no transcription, no summary.
  const failedNoSummaryStorage = await placeFixture(SUMMARY_USER_ID, FAILED_NO_SUMMARY_VIDEO_ID);
  await createVideo(prisma, {
    id: FAILED_NO_SUMMARY_VIDEO_ID,
    userId: SUMMARY_USER_ID,
    title: "Failed Without Summary",
    status: "failed",
    currentStage: "transcribe",
    storagePath: failedNoSummaryStorage,
    detectedLanguage: null,
    fileSizeBytes: sampleSize,
    failureReason: "Transcription service unavailable",
  });

  // foreign-summary-video: ready, owned by other user, with summary + transcription.
  const foreignStorage = await placeFixture(OTHER_SUMMARY_USER_ID, FOREIGN_VIDEO_ID);
  await createVideo(prisma, {
    id: FOREIGN_VIDEO_ID,
    userId: OTHER_SUMMARY_USER_ID,
    title: "Foreign Summary Video",
    status: "ready",
    currentStage: "done",
    storagePath: foreignStorage,
    detectedLanguage: "en",
    fileSizeBytes: sampleSize,
  });
  await prisma.transcription.create({
    data: {
      id: TX_FOREIGN_ID,
      videoId: FOREIGN_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: randomUUID(),
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "foreign transcription",
          },
        ],
      },
    },
  });
  await prisma.videoSummary.create({
    data: {
      id: SUMMARY_ROW_FOREIGN_ID,
      videoId: FOREIGN_VIDEO_ID,
      overview: "Foreign user's summary that should not leak.",
      keyTopics: ["Topic A", "Topic B", "Topic C"],
    },
  });

  console.log(
    JSON.stringify({
      summaryUser: {
        email: "summary@example.com",
        password: PASSWORD,
        cookie: `session_token=${SESSION_TOKEN}`,
      },
      otherSummaryUser: { email: "other-summary@example.com", password: PASSWORD },
      videos: {
        ready: READY_VIDEO_ID,
        processing: PROCESSING_VIDEO_ID,
        failedSummary: FAILED_SUMMARY_VIDEO_ID,
        failedNoSummary: FAILED_NO_SUMMARY_VIDEO_ID,
        foreign: FOREIGN_VIDEO_ID,
      },
    }),
  );

  await prisma.$disconnect();
}

async function loadSummaryFixture(): Promise<SummaryFixture> {
  const raw = await readFile(SUMMARY_FIXTURE, "utf8");
  return JSON.parse(raw) as SummaryFixture;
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
      // Pin nextAttemptAt to null for non-actionable rows so the worker pool
      // does not claim and mutate the seeded contract videos mid-evaluation.
      nextAttemptAt:
        input.status === "ready" ||
        input.status === "failed" ||
        input.status === "summarizing" ||
        input.status === "transcribing"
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
  const salt = "f10summaryseed00";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
