import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const PASSWORD = "Pass1234";
const ACTIVE_SESSION_TOKEN = "contract-active-session-token";
const REVOKED_SESSION_TOKEN = "contract-revoked-session-token";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const users = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Existing User",
    email: "existing@example.com",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Session User",
    email: "session@example.com",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Revoked User",
    email: "revoked@example.com",
  },
  {
    id: "66666666-6666-4666-8666-666666666666",
    name: "Upload User",
    email: "upload@example.com",
  },
] as const;

const existingUpload = {
  id: "77777777-7777-4777-8777-777777777777",
  storagePath: resolve("storage/videos/66666666-6666-4666-8666-666666666666/77777777-7777-4777-8777-777777777777/original.mp4"),
};

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const userIds = users.map((user) => user.id);
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: hashPassword(PASSWORD),
        isAdmin: false,
        status: "active",
      },
      update: {
        name: user.name,
        passwordHash: hashPassword(PASSWORD),
        isAdmin: false,
        status: "active",
        lastLoginAt: null,
      },
    });
  }

  await prisma.session.create({
    data: {
      id: "44444444-4444-4444-8444-444444444444",
      userId: users[1].id,
      tokenHash: hashToken(ACTIVE_SESSION_TOKEN),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  await prisma.session.create({
    data: {
      id: "55555555-5555-4555-8555-555555555555",
      userId: users[2].id,
      tokenHash: hashToken(REVOKED_SESSION_TOKEN),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      revokedAt: new Date(),
    },
  });
  await prisma.session.create({
    data: {
      id: "88888888-8888-4888-8888-888888888888",
      userId: users[3].id,
      tokenHash: hashToken("contract-upload-session-token"),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  await writeExistingUploadFile();
  await prisma.video.create({
    data: {
      id: existingUpload.id,
      userId: users[3].id,
      originalFilename: "Existing Upload.mp4",
      title: "Existing Upload",
      description: "",
      fileSizeBytes: 4,
      durationSeconds: "4.000",
      containerFormat: "mp4",
      storagePath: existingUpload.storagePath,
      thumbnailState: "placeholder",
      status: "validating",
      uploadedAt: new Date("2026-05-02T20:00:00.000Z"),
      updatedAt: new Date("2026-05-02T20:00:00.000Z"),
    },
  });

  console.log(
    JSON.stringify({
      existingUser: { email: "existing@example.com", password: PASSWORD },
      activeSessionUser: {
        email: "session@example.com",
        cookie: `session_token=${ACTIVE_SESSION_TOKEN}`,
      },
      revokedSessionUser: {
        email: "revoked@example.com",
        cookie: `session_token=${REVOKED_SESSION_TOKEN}`,
      },
      uploadUser: {
        email: "upload@example.com",
        password: PASSWORD,
        cookie: "session_token=contract-upload-session-token",
        existingVideo: existingUpload.id,
      },
    }),
  );
}

async function writeExistingUploadFile(): Promise<void> {
  const dir = existingUpload.storagePath.replace(/\/original\.mp4$/, "");
  await mkdir(dir, { recursive: true });
  await writeFile(existingUpload.storagePath, "seed");
}

function hashPassword(password: string): string {
  const salt = "f02contractseed00";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
await prisma.$disconnect();
