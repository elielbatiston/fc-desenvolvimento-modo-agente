import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const repoRoot = resolve("../..");
const originalFixture = resolve(
  repoRoot,
  "tests/fixtures/in-app-processing-notifications/seed-original.bin",
);
const thumbnailFixture = resolve(
  repoRoot,
  "tests/fixtures/in-app-processing-notifications/seed-thumbnail.jpg",
);

const users = {
  notif: {
    id: "a0000000-0000-4000-8000-000000000011",
    name: "Notification User",
    email: "notif@example.com",
    sessionToken: "contract-notif-session-token",
    sessionId: "a0000000-0000-4000-8000-000000000111",
  },
  other: {
    id: "a0000000-0000-4000-8000-000000000012",
    name: "Other Notification User",
    email: "other-notif@example.com",
  },
  admin: {
    id: "a0000000-0000-4000-8000-000000000013",
    name: "Admin Notification User",
    email: "admin-notif@example.com",
    sessionToken: "contract-admin-notif-session-token",
    sessionId: "a0000000-0000-4000-8000-000000000113",
  },
} as const;

type SeedVideo = {
  handle: string;
  id: string;
  userId: string;
  title: string;
  status: "validating" | "transcribing" | "summarizing" | "ready" | "failed";
  currentStage: "validate" | "transcribe" | "summarize" | "done";
  failureReason?: string | null;
  thumbnailState: "ready" | "placeholder";
  uploadedAt: string;
  updatedAt: string;
};

const NOW = Date.now();

function minutesAgo(minutes: number): string {
  return new Date(NOW - minutes * 60 * 1000).toISOString();
}

const seedVideos: SeedVideo[] = [
  {
    handle: "notif-video-validating",
    id: "a1000000-0000-4000-8000-000000000001",
    userId: users.notif.id,
    title: "Lecture 05 - RNN vs Attention",
    status: "validating",
    currentStage: "validate",
    thumbnailState: "placeholder",
    uploadedAt: minutesAgo(2),
    updatedAt: minutesAgo(1),
  },
  {
    handle: "notif-video-transcribing",
    id: "a1000000-0000-4000-8000-000000000002",
    userId: users.notif.id,
    title: "Transformer lecture - week 04",
    status: "transcribing",
    currentStage: "transcribe",
    thumbnailState: "placeholder",
    uploadedAt: minutesAgo(5),
    updatedAt: minutesAgo(2),
  },
  {
    handle: "notif-video-summarizing",
    id: "a1000000-0000-4000-8000-000000000003",
    userId: users.notif.id,
    title: "Standup 04-17 backend",
    status: "summarizing",
    currentStage: "summarize",
    thumbnailState: "ready",
    uploadedAt: minutesAgo(10),
    updatedAt: minutesAgo(3),
  },
  {
    handle: "notif-video-recent-ready",
    id: "a1000000-0000-4000-8000-000000000004",
    userId: users.notif.id,
    title: "Interview with Marisol take 2",
    status: "ready",
    currentStage: "done",
    thumbnailState: "ready",
    uploadedAt: minutesAgo(45),
    updatedAt: minutesAgo(30),
  },
  {
    handle: "notif-video-recent-failed",
    id: "a1000000-0000-4000-8000-000000000005",
    userId: users.notif.id,
    title: "Onboarding walkthrough v2",
    status: "failed",
    currentStage: "transcribe",
    thumbnailState: "placeholder",
    failureReason: "Transcription service unavailable",
    uploadedAt: minutesAgo(30),
    updatedAt: minutesAgo(15),
  },
  {
    handle: "notif-video-old-ready",
    id: "a1000000-0000-4000-8000-000000000006",
    userId: users.notif.id,
    title: "Old finished lecture",
    status: "ready",
    currentStage: "done",
    thumbnailState: "ready",
    uploadedAt: minutesAgo(100),
    updatedAt: minutesAgo(90),
  },
  {
    handle: "notif-video-old-failed",
    id: "a1000000-0000-4000-8000-000000000007",
    userId: users.notif.id,
    title: "Old failed lecture",
    status: "failed",
    currentStage: "transcribe",
    thumbnailState: "placeholder",
    failureReason: "Transcription service unavailable",
    uploadedAt: minutesAgo(130),
    updatedAt: minutesAgo(120),
  },
  {
    handle: "other-user-active-video",
    id: "a1000000-0000-4000-8000-000000000008",
    userId: users.other.id,
    title: "Foreign processing video",
    status: "transcribing",
    currentStage: "transcribe",
    thumbnailState: "placeholder",
    uploadedAt: minutesAgo(5),
    updatedAt: minutesAgo(2),
  },
  {
    handle: "admin-notif-video-validating",
    id: "a1000000-0000-4000-8000-000000000009",
    userId: users.admin.id,
    title: "Admin smoke video",
    status: "validating",
    currentStage: "validate",
    thumbnailState: "placeholder",
    uploadedAt: minutesAgo(2),
    updatedAt: minutesAgo(1),
  },
];

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const userIds = [users.notif.id, users.other.id, users.admin.id];
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userPreference.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(users.notif.id, users.notif.name, users.notif.email, false);
  await upsertUser(users.other.id, users.other.name, users.other.email, false);
  await upsertUser(users.admin.id, users.admin.name, users.admin.email, true);
  await createSession(users.notif.id, users.notif.sessionId, users.notif.sessionToken);
  await createSession(users.admin.id, users.admin.sessionId, users.admin.sessionToken);

  for (const seed of seedVideos) {
    await writeArtifacts(seed);
    await prisma.video.create({
      data: {
        id: seed.id,
        userId: seed.userId,
        originalFilename: `${seed.title}.mp4`,
        title: seed.title,
        description: "",
        fileSizeBytes: 524_288,
        durationSeconds: "60.000",
        containerFormat: "mp4",
        storagePath: storagePath(seed),
        thumbnailPath: seed.thumbnailState === "ready" ? thumbnailPath(seed) : null,
        thumbnailState: seed.thumbnailState,
        status: seed.status,
        failureReason: seed.failureReason ?? null,
        uploadedAt: new Date(seed.uploadedAt),
        updatedAt: new Date(seed.updatedAt),
        currentStage: seed.currentStage,
      },
    });
  }

  console.log(
    JSON.stringify({
      notifUser: {
        email: users.notif.email,
        password: PASSWORD,
        cookie: `session_token=${users.notif.sessionToken}`,
      },
      otherNotifUser: { email: users.other.email, password: PASSWORD },
      adminNotifUser: {
        email: users.admin.email,
        password: PASSWORD,
        cookie: `session_token=${users.admin.sessionToken}`,
      },
      videos: Object.fromEntries(seedVideos.map((seed) => [seed.handle, seed.id])),
    }),
  );
}

async function upsertUser(id: string, name: string, email: string, isAdmin: boolean): Promise<void> {
  await prisma.user.upsert({
    where: { email },
    create: {
      id,
      name,
      email,
      passwordHash: hashPassword(PASSWORD),
      isAdmin,
      status: "active",
    },
    update: {
      name,
      passwordHash: hashPassword(PASSWORD),
      isAdmin,
      status: "active",
      lastLoginAt: null,
    },
  });
}

async function createSession(userId: string, id: string, token: string): Promise<void> {
  await prisma.session.create({
    data: {
      id,
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
}

async function writeArtifacts(seed: SeedVideo): Promise<void> {
  await mkdir(dirname(storagePath(seed)), { recursive: true });
  await copyFile(originalFixture, storagePath(seed));
  if (seed.thumbnailState === "ready") {
    await mkdir(dirname(thumbnailPath(seed)), { recursive: true });
    await copyFile(thumbnailFixture, thumbnailPath(seed));
  }
}

function storagePath(seed: SeedVideo): string {
  return resolve("storage/videos", seed.userId, seed.id, "original.mp4");
}

function thumbnailPath(seed: SeedVideo): string {
  return resolve("storage/videos", "thumbnails", `${seed.id}.jpg`);
}

function hashPassword(password: string): string {
  const salt = "f11notifseed0000";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
await prisma.$disconnect();
