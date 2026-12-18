#!/usr/bin/env tsx
/**
 * F06 contract seed.
 *
 * Provisions the persistent state required by docs/F06-tag-organization/contract.md:
 *   - tag-user (Tag User) with one active session
 *   - other-tag-user (Other Tag User) with no session
 *   - tag-user tags: lecture, rnn, attention, draft, extra
 *   - other-tag-user tag: private
 *   - videos for tag-user with deterministic tag associations:
 *       * tag-video-lecture-rnn — { lecture, rnn }
 *       * tag-video-lecture-only — { lecture }
 *       * tag-video-attention-only — { attention }
 *       * tag-video-untagged — {}
 *       * tag-video-many-tags — { lecture, rnn, attention, draft, extra }
 *       * tag-video-folder-bucket — { lecture }
 *   - one foreign video for other-tag-user (other-user-video)
 *
 * The seed prints a single-line JSON descriptor with cookie tokens so the
 * contract evaluator can drive each item without booting the API.
 *
 * Run with: npx tsx scripts/seed-tag-contract.ts
 */

import "dotenv/config";
import { createHash, scryptSync } from "node:crypto";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const PASSWORD = "Pass1234";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const STORAGE_ROOT = resolve(process.env["VIDEO_STORAGE_ROOT"] ?? "storage/videos");

const tagUser = {
  id: "f6000000-0000-4000-8000-000000000001",
  name: "Tag User",
  email: "tag@example.com",
  sessionId: "f6000000-0000-4000-8000-000000000101",
  sessionToken: "f06-tag-user-session-token",
};

const otherTagUser = {
  id: "f6000000-0000-4000-8000-000000000002",
  name: "Other Tag User",
  email: "other-tag@example.com",
};

const tagSeed = {
  lecture: { handle: "tag-lecture", id: "f6000000-0000-4000-8000-00000000a001", name: "lecture" },
  rnn: { handle: "tag-rnn", id: "f6000000-0000-4000-8000-00000000a002", name: "rnn" },
  attention: { handle: "tag-attention", id: "f6000000-0000-4000-8000-00000000a003", name: "attention" },
  draft: { handle: "tag-draft", id: "f6000000-0000-4000-8000-00000000a004", name: "draft" },
  extra: { handle: "tag-extra", id: "f6000000-0000-4000-8000-00000000a005", name: "extra" },
} as const;

const otherTagSeed = {
  handle: "other-tag-user-tag",
  id: "f6000000-0000-4000-8000-00000000b001",
  name: "private",
};

type SeedVideo = {
  handle: string;
  id: string;
  userId: string;
  title: string;
  uploadedAt: string;
  tagIds: string[];
};

const videos: SeedVideo[] = [
  {
    handle: "tag-video-lecture-rnn",
    id: "f6000000-0000-4000-8000-000000001001",
    userId: tagUser.id,
    title: "Lecture On RNN",
    uploadedAt: "2026-05-02T10:00:00.000Z",
    tagIds: [tagSeed.lecture.id, tagSeed.rnn.id],
  },
  {
    handle: "tag-video-lecture-only",
    id: "f6000000-0000-4000-8000-000000001002",
    userId: tagUser.id,
    title: "Lecture Only",
    uploadedAt: "2026-05-02T11:00:00.000Z",
    tagIds: [tagSeed.lecture.id],
  },
  {
    handle: "tag-video-attention-only",
    id: "f6000000-0000-4000-8000-000000001003",
    userId: tagUser.id,
    title: "Attention Only",
    uploadedAt: "2026-05-02T12:00:00.000Z",
    tagIds: [tagSeed.attention.id],
  },
  {
    handle: "tag-video-untagged",
    id: "f6000000-0000-4000-8000-000000001004",
    userId: tagUser.id,
    title: "No Tags Yet",
    uploadedAt: "2026-05-02T13:00:00.000Z",
    tagIds: [],
  },
  {
    handle: "tag-video-many-tags",
    id: "f6000000-0000-4000-8000-000000001005",
    userId: tagUser.id,
    title: "Many Tags",
    uploadedAt: "2026-05-02T14:00:00.000Z",
    tagIds: [
      tagSeed.lecture.id,
      tagSeed.rnn.id,
      tagSeed.attention.id,
      tagSeed.draft.id,
      tagSeed.extra.id,
    ],
  },
  {
    handle: "tag-video-folder-bucket",
    id: "f6000000-0000-4000-8000-000000001006",
    userId: tagUser.id,
    title: "Folder Bucketed",
    uploadedAt: "2026-05-02T15:00:00.000Z",
    tagIds: [tagSeed.lecture.id],
  },
  {
    handle: "other-user-video",
    id: "f6000000-0000-4000-8000-000000001007",
    userId: otherTagUser.id,
    title: "Other User Video",
    uploadedAt: "2026-05-02T16:00:00.000Z",
    tagIds: [],
  },
];

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const userIds = [tagUser.id, otherTagUser.id];
  await prisma.videoTag.deleteMany({ where: { tag: { userId: { in: userIds } } } });
  await prisma.tag.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.video.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userPreference.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.session.deleteMany({ where: { userId: { in: userIds } } });

  await upsertUser(tagUser.id, tagUser.name, tagUser.email);
  await upsertUser(otherTagUser.id, otherTagUser.name, otherTagUser.email);
  await createSession(tagUser.id, tagUser.sessionId, tagUser.sessionToken);

  for (const tag of Object.values(tagSeed)) {
    await prisma.tag.create({
      data: { id: tag.id, userId: tagUser.id, name: tag.name },
    });
  }
  await prisma.tag.create({
    data: { id: otherTagSeed.id, userId: otherTagUser.id, name: otherTagSeed.name },
  });

  for (const seed of videos) {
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
        thumbnailState: "placeholder",
        thumbnailPath: null,
        status: "ready",
        failureReason: null,
        uploadedAt: new Date(seed.uploadedAt),
        updatedAt: new Date(seed.uploadedAt),
      },
    });
    for (const tagId of seed.tagIds) {
      await prisma.videoTag.create({ data: { videoId: seed.id, tagId } });
    }
  }

  console.log(
    JSON.stringify({
      tagUser: {
        email: tagUser.email,
        password: PASSWORD,
        cookie: `session_token=${tagUser.sessionToken}`,
        id: tagUser.id,
      },
      otherTagUser: { email: otherTagUser.email, password: PASSWORD, id: otherTagUser.id },
      tags: {
        lecture: tagSeed.lecture.id,
        rnn: tagSeed.rnn.id,
        attention: tagSeed.attention.id,
        draft: tagSeed.draft.id,
        extra: tagSeed.extra.id,
        otherUserTag: otherTagSeed.id,
      },
      videos: Object.fromEntries(videos.map((video) => [video.handle, video.id])),
      libraryFilterFolderOverride: `${videos[5]?.id}=synthetic-folder-courses`,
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

function storagePath(seed: SeedVideo): string {
  return resolve(STORAGE_ROOT, seed.userId, seed.id, "original.mp4");
}

function hashPassword(password: string): string {
  const salt = "f06tagseed000000";
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${digest}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

await main();
await prisma.$disconnect();
