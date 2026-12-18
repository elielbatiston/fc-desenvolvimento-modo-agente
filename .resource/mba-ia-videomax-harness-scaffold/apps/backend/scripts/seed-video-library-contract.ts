import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const repoRoot = resolve("../..");
const originalFixture = resolve(repoRoot, "tests/fixtures/video-library/seed-original.bin");
const thumbnailFixture = resolve(repoRoot, "tests/fixtures/video-library/seed-thumbnail.jpg");

const users = {
  library: {
    id: "90000000-0000-4000-8000-000000000001",
    name: "Library User",
    email: "library@example.com",
    sessionToken: "contract-library-session-token",
    sessionId: "90000000-0000-4000-8000-000000000101",
  },
  other: {
    id: "90000000-0000-4000-8000-000000000002",
    name: "Other User",
    email: "other@example.com",
  },
  fresh: {
    id: "90000000-0000-4000-8000-000000000003",
    name: "Fresh User",
    email: "fresh@example.com",
    sessionToken: "contract-fresh-session-token",
    sessionId: "90000000-0000-4000-8000-000000000103",
  },
} as const;

type SeedVideo = {
  handle: string;
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: "validating" | "transcribing" | "summarizing" | "ready" | "failed";
  failureReason?: string | null;
  uploadedAt: string;
  fileSizeBytes?: number;
  durationSeconds?: string;
  thumbnailState?: "ready" | "placeholder";
};

const libraryVideos: SeedVideo[] = [
  video("lib-video-ready", "0001", "Alpha Lecture", "ready", "2026-05-02T10:00:00.000Z", { thumbnailState: "ready", fileSizeBytes: 1_048_576 }),
  video("lib-video-validating", "0002", "Beta Recording", "validating", "2026-05-02T11:00:00.000Z"),
  video("lib-video-transcribing", "0003", "Gamma Meeting", "transcribing", "2026-05-02T12:00:00.000Z"),
  video("lib-video-summarizing", "0004", "Delta Workshop", "summarizing", "2026-05-02T13:00:00.000Z"),
  video("lib-video-failed", "0005", "Epsilon Talk", "failed", "2026-05-02T14:00:00.000Z", { failureReason: "Transcription service unavailable" }),
  video("lib-video-renamable", "0006", "Old Title", "ready", "2026-05-02T15:00:00.000Z"),
  video("lib-video-describable", "0007", "Description Subject", "ready", "2026-05-02T16:00:00.000Z"),
  video("lib-video-deletable", "0008", "Soon To Be Deleted", "ready", "2026-05-02T17:00:00.000Z", { thumbnailState: "ready" }),
  video("lib-video-delete-cleanup-failure", "0009", "Unreachable Files Video", "ready", "2026-05-02T18:00:00.000Z"),
  video("lib-video-retry-noop", "0010", "Already Ready", "ready", "2026-05-02T19:00:00.000Z"),
];

const otherUserVideo = video("other-user-video", "0011", "Foreign Video", "ready", "2026-05-02T20:00:00.000Z", {
  userId: users.other.id,
});

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const userIds = [users.library.id, users.other.id, users.fresh.id];
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userPreference.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(users.library.id, users.library.name, users.library.email);
  await upsertUser(users.other.id, users.other.name, users.other.email);
  await upsertUser(users.fresh.id, users.fresh.name, users.fresh.email);
  await createSession(users.library.id, users.library.sessionId, users.library.sessionToken);
  await createSession(users.fresh.id, users.fresh.sessionId, users.fresh.sessionToken);
  await prisma.userPreference.create({
    data: { userId: users.library.id, libraryViewMode: "grid" },
  });

  for (const seed of [...libraryVideos, otherUserVideo]) {
    await writeArtifacts(seed);
    await prisma.video.create({
      data: {
        id: seed.id,
        userId: seed.userId,
        originalFilename: `${seed.title}.mp4`,
        title: seed.title,
        description: seed.description ?? "",
        fileSizeBytes: seed.fileSizeBytes ?? 524_288,
        durationSeconds: seed.durationSeconds ?? "60.000",
        containerFormat: "mp4",
        storagePath: storagePath(seed),
        thumbnailPath: seed.thumbnailState === "ready" ? thumbnailPath(seed) : null,
        thumbnailState: seed.thumbnailState ?? "placeholder",
        status: seed.status,
        failureReason: seed.status === "failed" ? seed.failureReason ?? "Unknown failure" : null,
        uploadedAt: new Date(seed.uploadedAt),
        updatedAt: new Date(seed.uploadedAt),
      },
    });
  }

  console.log(
    JSON.stringify({
      libraryUser: {
        email: users.library.email,
        password: PASSWORD,
        cookie: `session_token=${users.library.sessionToken}`,
      },
      freshUser: {
        email: users.fresh.email,
        password: PASSWORD,
        cookie: `session_token=${users.fresh.sessionToken}`,
      },
      otherUser: { email: users.other.email, password: PASSWORD },
      cleanupFailureVideoId: libraryVideos.find((seed) => seed.handle === "lib-video-delete-cleanup-failure")?.id,
    }),
  );
}

async function upsertUser(id: string, name: string, email: string): Promise<void> {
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

function video(
  handle: string,
  suffix: string,
  title: string,
  status: SeedVideo["status"],
  uploadedAt: string,
  overrides: Partial<SeedVideo> = {},
): SeedVideo {
  return {
    handle,
    id: `91000000-0000-4000-8000-00000000${suffix}`,
    userId: users.library.id,
    title,
    status,
    uploadedAt,
    ...overrides,
  };
}

function storagePath(seed: SeedVideo): string {
  return resolve("storage/videos", seed.userId, seed.id, "original.mp4");
}

function thumbnailPath(seed: SeedVideo): string {
  return resolve("storage/videos", "thumbnails", `${seed.id}.jpg`);
}

function hashPassword(password: string): string {
  const salt = "f04libraryseed00";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
await prisma.$disconnect();
