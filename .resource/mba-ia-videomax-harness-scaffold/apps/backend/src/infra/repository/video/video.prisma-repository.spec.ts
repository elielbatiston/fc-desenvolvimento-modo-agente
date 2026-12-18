import { describe, expect, it } from "vitest";
import { PrismaVideoRepository, type PrismaVideoClient } from "./video.prisma-repository";
import type { VideoPersistenceRecord } from "./video.mapper";

describe("PrismaVideoRepository", () => {
  it("does_not_claim_a_video_when_another_worker_wins_the_lease_race", async () => {
    const row = makeVideoRow();
    const prisma = new FakePrismaVideoClient([row], 0);
    const repository = new PrismaVideoRepository(prisma);

    const claimed = await repository.claimNextProcessable({
      workerId: "worker-1",
      now: new Date("2026-05-03T00:00:00.000Z"),
      leaseUntil: new Date("2026-05-03T00:10:00.000Z"),
    });

    expect(claimed).toBeNull();
    expect(prisma.lastUpdateManyWhere?.["id"]).toBe(row.id);
    expect(prisma.lastUpdateManyWhere?.["OR"]).toEqual([
      { leaseOwner: null },
      { leaseExpiresAt: null },
      { leaseExpiresAt: { lte: new Date("2026-05-03T00:00:00.000Z") } },
    ]);
  });

  it("claims_a_video_only_after_the_conditional_lease_update_succeeds", async () => {
    const row = makeVideoRow();
    const prisma = new FakePrismaVideoClient([row], 1);
    const repository = new PrismaVideoRepository(prisma);

    const claimed = await repository.claimNextProcessable({
      workerId: "worker-1",
      now: new Date("2026-05-03T00:00:00.000Z"),
      leaseUntil: new Date("2026-05-03T00:10:00.000Z"),
    });

    expect(claimed?.id).toBe(row.id);
    expect(claimed?.leaseOwner).toBe("worker-1");
  });
});

class FakePrismaVideoClient implements PrismaVideoClient {
  readonly video: {
    findUnique: PrismaVideoClient["video"]["findUnique"];
    findMany: PrismaVideoClient["video"]["findMany"];
    upsert: PrismaVideoClient["video"]["upsert"];
    update: PrismaVideoClient["video"]["update"];
    updateMany: PrismaVideoClient["video"]["updateMany"];
    deleteMany: PrismaVideoClient["video"]["deleteMany"];
  };

  lastUpdateManyWhere: Record<string, unknown> | null = null;

  constructor(rows: VideoPersistenceRecord[], updateManyCount: number) {
    this.video = {
      findUnique: () => Promise.resolve(rows[0] ?? null),
      findMany: () => Promise.resolve(rows),
      upsert: () => Promise.resolve(rows[0] ?? makeVideoRow()),
      update: () => Promise.resolve(rows[0] ?? makeVideoRow()),
      updateMany: (input) => {
        this.lastUpdateManyWhere = input.where;
        return Promise.resolve({ count: updateManyCount });
      },
      deleteMany: () => Promise.resolve({ count: 0 }),
    };
  }
}

function makeVideoRow(): VideoPersistenceRecord {
  const now = new Date("2026-05-03T00:00:00.000Z");
  return {
    id: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    originalFilename: "sample.mp4",
    title: "sample",
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: "1.000",
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
    thumbnailPath: null,
    thumbnailState: "placeholder",
    status: "validating",
    failureReason: null,
    uploadedAt: now,
    updatedAt: now,
    currentStage: "validate",
    currentAttempt: 0,
    nextAttemptAt: now,
    leaseOwner: null,
    leaseExpiresAt: null,
    detectedLanguage: null,
    folderId: null,
  };
}
