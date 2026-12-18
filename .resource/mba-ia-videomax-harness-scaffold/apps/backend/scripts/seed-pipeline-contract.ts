import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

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

const PIPELINE_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const OTHER_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const SESSION_ID_PRIMARY = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1";
const SESSION_TOKEN = "pipeline-contract-session-token";

const FRESH_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc11";
const OVER_DURATION_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc12";
const UNREADABLE_AUDIO_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc13";
const FLAKY_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc14";
const FAILED_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc15";
const READY_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc16";
const CRASH_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc17";
const SUMMARY_FAILED_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc18";
const OTHER_USER_FAILED_VIDEO_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccc19";

const TRANSCRIPTION_READY_ID = "dddddddd-dddd-4ddd-8ddd-ddddddddd111";
const TRANSCRIPTION_PARTIAL_ID = "dddddddd-dddd-4ddd-8ddd-ddddddddd222";

const STORAGE_ROOT = resolve(process.env["VIDEO_STORAGE_ROOT"] ?? "storage/videos");

async function main(): Promise<void> {
  const PrismaModule = await import("@prisma/client");
  const PrismaClientCtor = (PrismaModule as unknown as { PrismaClient: new () => AnyPrisma }).PrismaClient;
  const prisma: AnyPrisma = new PrismaClientCtor();

  const userIds = [PIPELINE_USER_ID, OTHER_USER_ID];
  await prisma.processingAttempt.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.videoSummary.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.transcription.deleteMany({ where: { videoId: { in: [] } } });
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await prisma.user.upsert({
    where: { id: PIPELINE_USER_ID },
    create: {
      id: PIPELINE_USER_ID,
      name: "Pipeline User",
      email: "pipeline@example.com",
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
    },
    update: {
      name: "Pipeline User",
      email: "pipeline@example.com",
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
      lastLoginAt: null,
    },
  });
  await prisma.user.upsert({
    where: { id: OTHER_USER_ID },
    create: {
      id: OTHER_USER_ID,
      name: "Other Pipeline User",
      email: "other-pipeline@example.com",
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
    },
    update: {
      name: "Other Pipeline User",
      email: "other-pipeline@example.com",
      passwordHash: hashPassword(PASSWORD),
      isAdmin: false,
      status: "active",
      lastLoginAt: null,
    },
  });

  await prisma.session.create({
    data: {
      id: SESSION_ID_PRIMARY,
      userId: PIPELINE_USER_ID,
      tokenHash: hashToken(SESSION_TOKEN),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });

  const now = new Date();
  await createVideo(prisma, {
    id: FRESH_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "validating",
    currentStage: "validate",
    currentAttempt: 0,
    nextAttemptAt: now,
    storagePath: await placeFixture(FRESH_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
    originalFilename: "short-clip.mp4",
  });
  await createVideo(prisma, {
    id: OVER_DURATION_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "validating",
    currentStage: "validate",
    currentAttempt: 0,
    nextAttemptAt: now,
    storagePath: await placeFixture(OVER_DURATION_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: null,
    originalFilename: "over-duration.mp4",
  });
  await createVideo(prisma, {
    id: UNREADABLE_AUDIO_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "validating",
    currentStage: "validate",
    currentAttempt: 0,
    nextAttemptAt: now,
    storagePath: await placeFixture(UNREADABLE_AUDIO_VIDEO_ID, "unreadable-audio.mp4"),
    durationSeconds: "30.000",
    originalFilename: "unreadable-audio.mp4",
  });
  await createVideo(prisma, {
    id: FLAKY_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "transcribing",
    currentStage: "transcribe",
    currentAttempt: 0,
    nextAttemptAt: now,
    storagePath: await placeFixture(FLAKY_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
  });
  await createVideo(prisma, {
    id: FAILED_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "failed",
    currentStage: "transcribe",
    currentAttempt: 3,
    nextAttemptAt: null,
    failureReason: "Transcription service unavailable",
    storagePath: await placeFixture(FAILED_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
  });
  await createVideo(prisma, {
    id: READY_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "ready",
    currentStage: "done",
    currentAttempt: 0,
    nextAttemptAt: null,
    storagePath: await placeFixture(READY_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
    detectedLanguage: "en",
  });
  await prisma.transcription.create({
    data: {
      id: TRANSCRIPTION_READY_ID,
      videoId: READY_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: "ffffffff-ffff-4fff-8fff-ffffffffff01",
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "hello world",
          },
        ],
      },
    },
  });
  await prisma.video.update({
    where: { id: READY_VIDEO_ID },
    data: { detectedLanguage: "en" },
  });
  await createVideo(prisma, {
    id: CRASH_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "transcribing",
    currentStage: "transcribe",
    currentAttempt: 0,
    nextAttemptAt: now,
    leaseOwner: "dead-worker",
    leaseExpiresAt: new Date(Date.now() - 60_000),
    storagePath: await placeFixture(CRASH_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
  });
  await createVideo(prisma, {
    id: SUMMARY_FAILED_VIDEO_ID,
    userId: PIPELINE_USER_ID,
    status: "failed",
    currentStage: "summarize",
    currentAttempt: 3,
    nextAttemptAt: null,
    failureReason: "Summary generation failed",
    storagePath: await placeFixture(SUMMARY_FAILED_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
    detectedLanguage: "en",
  });
  await prisma.transcription.create({
    data: {
      id: TRANSCRIPTION_PARTIAL_ID,
      videoId: SUMMARY_FAILED_VIDEO_ID,
      detectedLanguage: "en",
      segments: {
        create: [
          {
            id: "ffffffff-ffff-4fff-8fff-ffffffffff02",
            segmentIndex: 0,
            startSeconds: "0.000",
            endSeconds: "1.500",
            text: "summary failed but transcription survives",
          },
        ],
      },
    },
  });
  await createVideo(prisma, {
    id: OTHER_USER_FAILED_VIDEO_ID,
    userId: OTHER_USER_ID,
    status: "failed",
    currentStage: "transcribe",
    currentAttempt: 3,
    nextAttemptAt: null,
    failureReason: "Transcription service unavailable",
    storagePath: await placeFixture(OTHER_USER_FAILED_VIDEO_ID, "short-clip.mp4"),
    durationSeconds: "30.000",
  });

  console.log(
    JSON.stringify({
      pipelineUser: {
        email: "pipeline@example.com",
        password: PASSWORD,
        cookie: `session_token=${SESSION_TOKEN}`,
      },
      otherPipelineUser: { email: "other-pipeline@example.com", password: PASSWORD },
      videos: {
        freshUpload: FRESH_VIDEO_ID,
        overDurationUpload: OVER_DURATION_VIDEO_ID,
        unreadableAudioUpload: UNREADABLE_AUDIO_VIDEO_ID,
        transcribeFlaky: FLAKY_VIDEO_ID,
        transcribeFailed: FAILED_VIDEO_ID,
        ready: READY_VIDEO_ID,
        crashRecoverable: CRASH_VIDEO_ID,
        summaryFailedWithTranscription: SUMMARY_FAILED_VIDEO_ID,
        otherUserFailed: OTHER_USER_FAILED_VIDEO_ID,
      },
    }),
  );

  await prisma.$disconnect();
}

type CreateVideoInput = {
  id: string;
  userId: string;
  status: string;
  currentStage: string;
  currentAttempt: number;
  nextAttemptAt: Date | null;
  storagePath: string;
  durationSeconds: string | null;
  originalFilename?: string;
  failureReason?: string;
  leaseOwner?: string | null;
  leaseExpiresAt?: Date | null;
  detectedLanguage?: string | null;
};

async function createVideo(prisma: AnyPrisma, input: CreateVideoInput): Promise<void> {
  await prisma.video.create({
    data: {
      id: input.id,
      userId: input.userId,
      originalFilename: input.originalFilename ?? `${input.id}.mp4`,
      title: input.id,
      description: "",
      fileSizeBytes: 4096,
      durationSeconds: input.durationSeconds,
      containerFormat: "mp4",
      storagePath: input.storagePath,
      thumbnailState: "placeholder",
      status: input.status,
      failureReason: input.failureReason ?? null,
      uploadedAt: new Date(),
      updatedAt: new Date(),
      currentStage: input.currentStage,
      currentAttempt: input.currentAttempt,
      nextAttemptAt: input.nextAttemptAt,
      leaseOwner: input.leaseOwner ?? null,
      leaseExpiresAt: input.leaseExpiresAt ?? null,
      detectedLanguage: input.detectedLanguage ?? null,
    },
  });
}

async function placeFixture(videoId: string, fixtureName: string): Promise<string> {
  const dir = `${STORAGE_ROOT}/${PIPELINE_USER_ID}/${videoId}`;
  await mkdir(dir, { recursive: true });
  const target = `${dir}/original.mp4`;
  await writeFile(target, `seed-fixture:${fixtureName}`);
  return target;
}

function hashPassword(password: string): string {
  const salt = "f07pipelineseed00";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
