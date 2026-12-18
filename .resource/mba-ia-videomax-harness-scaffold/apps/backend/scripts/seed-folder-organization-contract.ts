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
  folder: {
    id: "92000000-0000-4000-8000-000000000001",
    name: "Folder User",
    email: "folder@example.com",
    sessionToken: "contract-folder-session-token",
    sessionId: "92000000-0000-4000-8000-000000000101",
  },
  other: {
    id: "92000000-0000-4000-8000-000000000002",
    name: "Other User",
    email: "other-folder@example.com",
    sessionToken: "contract-other-folder-session-token",
    sessionId: "92000000-0000-4000-8000-000000000102",
  },
} as const;

const folders = {
  courses: {
    handle: "folder-courses",
    id: "92100000-0000-4000-8000-000000000001",
    userId: users.folder.id,
    name: "Courses",
  },
  meetings: {
    handle: "folder-meetings",
    id: "92100000-0000-4000-8000-000000000002",
    userId: users.folder.id,
    name: "Meetings",
  },
  archive: {
    handle: "folder-archive",
    id: "92100000-0000-4000-8000-000000000003",
    userId: users.folder.id,
    name: "Archive",
  },
  otherUserFolder: {
    handle: "other-user-folder",
    id: "92100000-0000-4000-8000-000000000004",
    userId: users.other.id,
    name: "Foreign Folder",
  },
} as const;

type SeedVideo = {
  handle: string;
  id: string;
  userId: string;
  title: string;
  uploadedAt: string;
  folderId: string | null;
  thumbnailState?: "ready" | "placeholder";
};

const videos: SeedVideo[] = [
  video("vid-in-courses", "0001", users.folder.id, "NLP Lecture", "2026-05-02T10:00:00.000Z", folders.courses.id),
  video(
    "vid-also-in-courses",
    "0002",
    users.folder.id,
    "Transformers Lecture",
    "2026-05-02T11:00:00.000Z",
    folders.courses.id,
  ),
  video("vid-in-meetings", "0003", users.folder.id, "Sprint Review", "2026-05-02T12:00:00.000Z", folders.meetings.id),
  video("vid-unfiled-a", "0004", users.folder.id, "Unfiled Recording A", "2026-05-02T13:00:00.000Z", null),
  video("vid-unfiled-b", "0005", users.folder.id, "Unfiled Recording B", "2026-05-02T14:00:00.000Z", null),
];

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const userIds = [users.folder.id, users.other.id];
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.folder.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userPreference.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(users.folder.id, users.folder.name, users.folder.email);
  await upsertUser(users.other.id, users.other.name, users.other.email);
  await createSession(users.folder.id, users.folder.sessionId, users.folder.sessionToken);
  await createSession(users.other.id, users.other.sessionId, users.other.sessionToken);
  await prisma.userPreference.create({
    data: { userId: users.folder.id, libraryViewMode: "grid" },
  });

  for (const folder of Object.values(folders)) {
    await prisma.folder.create({
      data: {
        id: folder.id,
        userId: folder.userId,
        name: folder.name,
      },
    });
  }

  for (const seed of videos) {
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
        thumbnailState: seed.thumbnailState ?? "placeholder",
        status: "ready",
        failureReason: null,
        uploadedAt: new Date(seed.uploadedAt),
        updatedAt: new Date(seed.uploadedAt),
        folderId: seed.folderId,
      },
    });
  }

  console.log(
    JSON.stringify({
      folderUser: {
        email: users.folder.email,
        password: PASSWORD,
        cookie: `session_token=${users.folder.sessionToken}`,
      },
      otherUser: {
        email: users.other.email,
        password: PASSWORD,
        cookie: `session_token=${users.other.sessionToken}`,
      },
      folders,
      videos: videos.map((seed) => ({ handle: seed.handle, id: seed.id, folderId: seed.folderId })),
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
  userId: string,
  title: string,
  uploadedAt: string,
  folderId: string | null,
): SeedVideo {
  return {
    handle,
    id: `92200000-0000-4000-8000-00000000${suffix}`,
    userId,
    title,
    uploadedAt,
    folderId,
  };
}

function storagePath(seed: SeedVideo): string {
  return resolve("storage/videos", seed.userId, seed.id, "original.mp4");
}

function thumbnailPath(seed: SeedVideo): string {
  return resolve("storage/videos", "thumbnails", `${seed.id}.jpg`);
}

function hashPassword(password: string): string {
  const salt = "f05folderseed000";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
await prisma.$disconnect();
