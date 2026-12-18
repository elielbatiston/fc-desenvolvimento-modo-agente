#!/usr/bin/env tsx
/**
 * F12 contract seed.
 *
 * Provisions the persistent state required by `docs/F12-administration-panel/contract.md`:
 *   - admin-user (Admin Owner)
 *   - second-admin-user
 *   - regular-user (with two ready videos)
 *   - suspendable-user (with one active session)
 *   - already-suspended-user (no session, status = suspended)
 *   - deletable-user (with two videos that have ready thumbnails and originals on disk)
 *   - cleanup-failure-user (with one video subject to a deterministic cleanup-failure override)
 *   - search-target-user (Searchable Person)
 *   - 60 pagination-NN users (zero videos each)
 *
 * Run with: npx tsx scripts/seed-admin-contract.ts
 */

import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { mkdir, writeFile, copyFile, access } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const HERE = dirname(fileURLToPath(import.meta.url));
const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const STORAGE_ROOT = resolve(process.env["VIDEO_STORAGE_ROOT"] ?? "storage/videos");
const FIXTURE_ROOT = resolve(HERE, "../../../tests/fixtures/admin-panel");
const SEED_THUMB_SOURCE = resolve(FIXTURE_ROOT, "seed-thumbnail.jpg");
const SEED_ORIGINAL_SOURCE = resolve(FIXTURE_ROOT, "seed-original.bin");

type SeedUser = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  status: "active" | "suspended";
  createdAt: Date;
  sessionToken?: string | null;
  videos?: SeedVideo[];
};

type SeedVideo = {
  id: string;
  title: string;
};

const FIXED_USERS: SeedUser[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Admin Owner",
    email: "admin@example.com",
    isAdmin: true,
    status: "active",
    createdAt: new Date("2026-04-01T10:00:00.000Z"),
    sessionToken: "f12-admin-session-token",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Second Admin",
    email: "admin2@example.com",
    isAdmin: true,
    status: "active",
    createdAt: new Date("2026-04-01T10:30:00.000Z"),
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Regular User",
    email: "regular@example.com",
    isAdmin: false,
    status: "active",
    createdAt: new Date("2026-04-15T10:00:00.000Z"),
    sessionToken: "f12-regular-session-token",
    videos: [
      { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1", title: "Regular video A" },
      { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2", title: "Regular video B" },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    name: "Suspendable User",
    email: "suspendable@example.com",
    isAdmin: false,
    status: "active",
    createdAt: new Date("2026-04-16T10:00:00.000Z"),
    sessionToken: "f12-suspendable-session-token",
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    name: "Already Suspended",
    email: "suspended@example.com",
    isAdmin: false,
    status: "suspended",
    createdAt: new Date("2026-04-17T10:00:00.000Z"),
  },
  {
    id: "66666666-6666-4666-8666-666666666666",
    name: "Deletable User",
    email: "deletable@example.com",
    isAdmin: false,
    status: "active",
    createdAt: new Date("2026-04-18T10:00:00.000Z"),
    sessionToken: "f12-deletable-session-token",
    videos: [
      { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1", title: "Deletable video A" },
      { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2", title: "Deletable video B" },
    ],
  },
  {
    id: "77777777-7777-4777-8777-777777777777",
    name: "Cleanup Failure User",
    email: "cleanup@example.com",
    isAdmin: false,
    status: "active",
    createdAt: new Date("2026-04-19T10:00:00.000Z"),
    videos: [{ id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc1", title: "Cleanup failure video" }],
  },
  {
    id: "88888888-8888-4888-8888-888888888881",
    name: "Searchable Person",
    email: "searchable.person@example.com",
    isAdmin: false,
    status: "active",
    createdAt: new Date("2026-04-20T10:00:00.000Z"),
  },
];

function buildPaginationUsers(): SeedUser[] {
  const users: SeedUser[] = [];
  // Pagination users sit between `admin-user` (2026-04-01T10:00:00Z) and
  // `regular-user` (2026-04-15T10:00:00Z): newer than admin (per the contract
  // Prerequisite) but older than every other fixed non-admin user, so the
  // 8 named fixed users still appear on page 1 of the default `createdAt desc`
  // sort. Each pagination user is 1 hour apart, ascending by index.
  // Index 1 → 2026-04-02T10:00:00Z; Index 60 → 2026-04-04T21:00:00Z.
  const baseEpoch = Date.UTC(2026, 3, 2, 10, 0, 0); // April 2, 2026 10:00 UTC
  for (let index = 1; index <= 60; index += 1) {
    const padded = String(index).padStart(2, "0");
    const last = padded.repeat(6); // 12 hex chars
    users.push({
      id: `9999${padded}aa-9999-49aa-89aa-${last}`,
      name: `Pagination User ${padded}`,
      email: `pagination${padded}@example.com`,
      isAdmin: false,
      status: "active",
      createdAt: new Date(baseEpoch + (index - 1) * 60 * 60 * 1000),
    });
  }
  return users;
}

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await ensureFixtures();
  const allUsers = [...FIXED_USERS, ...buildPaginationUsers()];
  await prisma.video.deleteMany({ where: { userId: { in: allUsers.map((u) => u.id) } } });
  await prisma.session.deleteMany({ where: { userId: { in: allUsers.map((u) => u.id) } } });
  await prisma.user.deleteMany({ where: { id: { in: allUsers.map((u) => u.id) } } });

  for (const user of allUsers) {
    await prisma.user.create({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: hashPassword(PASSWORD),
        isAdmin: user.isAdmin,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.createdAt,
      },
    });
    if (user.sessionToken) {
      await prisma.session.create({
        data: {
          id: deriveSessionId(user.id),
          userId: user.id,
          tokenHash: hashToken(user.sessionToken),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
      });
    }
    for (const [index, video] of (user.videos ?? []).entries()) {
      const dir = resolve(STORAGE_ROOT, user.id, video.id);
      await mkdir(dir, { recursive: true });
      const storagePath = resolve(dir, "original.bin");
      const thumbnailPath = resolve(dir, "thumbnail.jpg");
      await copyFile(SEED_ORIGINAL_SOURCE, storagePath);
      await copyFile(SEED_THUMB_SOURCE, thumbnailPath);
      await prisma.video.create({
        data: {
          id: video.id,
          userId: user.id,
          originalFilename: `${video.title}.mp4`,
          title: video.title,
          description: "",
          fileSizeBytes: 4,
          durationSeconds: "10.000",
          containerFormat: "mp4",
          storagePath,
          thumbnailPath,
          thumbnailState: "ready",
          status: "ready",
          uploadedAt: new Date(user.createdAt.getTime() + (index + 1) * 60_000),
          updatedAt: new Date(user.createdAt.getTime() + (index + 1) * 60_000),
        },
      });
    }
  }

  console.log(
    JSON.stringify({
      seeded: allUsers.length,
      videoCount: await prisma.video.count(),
      adminCookie: `session_token=f12-admin-session-token`,
      regularCookie: `session_token=f12-regular-session-token`,
      suspendableCookie: `session_token=f12-suspendable-session-token`,
      deletableCookie: `session_token=f12-deletable-session-token`,
    }),
  );
}

async function ensureFixtures(): Promise<void> {
  await assertExists(SEED_THUMB_SOURCE);
  await assertExists(SEED_ORIGINAL_SOURCE);
}

async function assertExists(path: string): Promise<void> {
  try {
    await access(path);
  } catch {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "seed");
  }
}

function hashPassword(password: string): string {
  const salt = "f12adminseed00000";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function deriveSessionId(userId: string): string {
  return `${userId.slice(0, 8)}-1111-4222-8333-${userId.slice(-12)}`;
}

await main();
await prisma.$disconnect();
