import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import { Tag } from "@/domain/tag/tag.entity";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryTagRepository } from "@/infra/repository/tag/tag.in-memory-repository";
import { InMemoryVideoTagRepository } from "@/infra/repository/tag/video-tag.in-memory-repository";
import { InMemoryVideoQueries } from "./video.in-memory-queries";

describe("InMemoryVideoQueries", () => {
  it("returns_owned_read_models", async () => {
    const repository = new InMemoryVideoRepository([makeVideo("user-1", "Query.mp4")]);
    const queries = new InMemoryVideoQueries(repository);

    const rows = await queries.listByOwner("user-1", "recent");

    expect(rows[0]?.title).toBe("Query");
    expect(rows[0]?.thumbnailState).toBe("placeholder");
    expect(rows[0]?.tags).toEqual([]);
  });

  it("applies_tag_id_or_filter", async () => {
    const videoA = makeVideo("user-1", "A.mp4");
    const videoB = makeVideo("user-1", "B.mp4");
    const tagAlpha = Tag.create({ userId: "user-1", name: "alpha" });
    const tagBeta = Tag.create({ userId: "user-1", name: "beta" });
    const repository = new InMemoryVideoRepository([videoA, videoB]);
    const tags = new InMemoryTagRepository([tagAlpha, tagBeta]);
    const joins = new InMemoryVideoTagRepository(tags);
    await joins.replaceTagsForVideo(videoA.id, [tagAlpha.id]);
    await joins.replaceTagsForVideo(videoB.id, [tagBeta.id]);
    const queries = new InMemoryVideoQueries(repository, "/media", joins);

    const rows = await queries.listByOwner("user-1", "recent", { tagIds: [tagAlpha.id] });

    expect(rows.map((row) => row.id)).toEqual([videoA.id]);
  });

  it("applies_folder_id_and_filter", async () => {
    const videoA = makeVideo("user-1", "A.mp4");
    const videoB = makeVideo("user-1", "B.mp4");
    const repository = new InMemoryVideoRepository([videoA, videoB]);
    const tags = new InMemoryTagRepository();
    const joins = new InMemoryVideoTagRepository(tags);
    const queries = new InMemoryVideoQueries(repository, "/media", joins, (videoId) =>
      videoId === videoA.id ? "folder-A" : null,
    );

    const rows = await queries.listByOwner("user-1", "recent", {
      folderFilter: { kind: "folder", folderId: "folder-A" },
    });

    expect(rows.map((row) => row.id)).toEqual([videoA.id]);
  });

  it("applies_tag_or_combined_with_folder_and", async () => {
    const videoA = makeVideo("user-1", "A.mp4");
    const videoB = makeVideo("user-1", "B.mp4");
    const tagAlpha = Tag.create({ userId: "user-1", name: "alpha" });
    const repository = new InMemoryVideoRepository([videoA, videoB]);
    const tags = new InMemoryTagRepository([tagAlpha]);
    const joins = new InMemoryVideoTagRepository(tags);
    await joins.replaceTagsForVideo(videoA.id, [tagAlpha.id]);
    await joins.replaceTagsForVideo(videoB.id, [tagAlpha.id]);
    const queries = new InMemoryVideoQueries(repository, "/media", joins, (videoId) =>
      videoId === videoA.id ? "folder-A" : null,
    );

    const rows = await queries.listByOwner("user-1", "recent", {
      tagIds: [tagAlpha.id],
      folderFilter: { kind: "folder", folderId: "folder-A" },
    });

    expect(rows.map((row) => row.id)).toEqual([videoA.id]);
  });

  it("filters_by_folder_id", async () => {
    const inFolder = makeVideo("InFolder.mp4");
    inFolder.assignToFolder("770e8400-e29b-41d4-a716-446655440010");
    const unfiled = makeVideo("Unfiled.mp4");
    const repository = new InMemoryVideoRepository([inFolder, unfiled]);
    const queries = new InMemoryVideoQueries(repository);

    const rows = await queries.listByOwner("user-1", "recent", {
      folderFilter: { kind: "folder", folderId: "770e8400-e29b-41d4-a716-446655440010" },
    });

    expect(rows.map((row) => row.title)).toEqual(["InFolder"]);
  });

  it("filters_by_unfiled", async () => {
    const inFolder = makeVideo("InFolder.mp4");
    inFolder.assignToFolder("770e8400-e29b-41d4-a716-446655440010");
    const unfiled = makeVideo("Unfiled.mp4");
    const repository = new InMemoryVideoRepository([inFolder, unfiled]);
    const queries = new InMemoryVideoQueries(repository);

    const rows = await queries.listByOwner("user-1", "recent", {
      folderFilter: { kind: "unfiled" },
    });

    expect(rows.map((row) => row.title)).toEqual(["Unfiled"]);
  });

  it("tag_filter_returns_empty_when_no_tag_table_provider_is_supplied", async () => {
    const repository = new InMemoryVideoRepository([makeVideo("Query.mp4")]);
    const queries = new InMemoryVideoQueries(repository);

    const rows = await queries.listByOwner("user-1", "recent", {
      folderFilter: { kind: "any" },
      tagIds: ["770e8400-e29b-41d4-a716-446655440099"],
    });

    expect(rows).toHaveLength(0);
  });

  it("notification_feed_includes_validating_transcribing_summarizing", async () => {
    const repository = new InMemoryVideoRepository([
      restoreVideo({ id: id("0001"), title: "validating", status: "validating", currentStage: "validate" }),
      restoreVideo({ id: id("0002"), title: "transcribing", status: "transcribing", currentStage: "transcribe" }),
      restoreVideo({ id: id("0003"), title: "summarizing", status: "summarizing", currentStage: "summarize" }),
    ]);
    const queries = new InMemoryVideoQueries(repository);

    const entries = await queries.findNotificationFeedForUser("user-1", new Date("2026-05-02T22:00:00.000Z"));

    expect(entries.map((entry) => entry.status).sort()).toEqual(["summarizing", "transcribing", "validating"]);
    for (const entry of entries) expect(entry.terminalAt).toBeNull();
  });

  it("notification_feed_includes_ready_within_sixty_minutes", async () => {
    const now = new Date("2026-05-02T22:00:00.000Z");
    const recent = new Date(now.getTime() - 30 * 60 * 1000);
    const repository = new InMemoryVideoRepository([
      restoreVideo({
        id: id("0010"),
        title: "ready-recent",
        status: "ready",
        thumbnailState: "ready",
        thumbnailPath: "/storage/thumb.jpg",
        updatedAt: recent,
      }),
    ]);
    const queries = new InMemoryVideoQueries(repository);

    const entries = await queries.findNotificationFeedForUser("user-1", now);

    expect(entries).toHaveLength(1);
    expect(entries[0]?.status).toBe("ready");
    expect(entries[0]?.terminalAt).toBe(recent.toISOString());
    expect(entries[0]?.thumbnailUrl).toMatch(/\/media\/thumbnails\//);
    expect(entries[0]?.progressPercent).toBe(100);
  });

  it("notification_feed_includes_failed_within_sixty_minutes", async () => {
    const now = new Date("2026-05-02T22:00:00.000Z");
    const recent = new Date(now.getTime() - 15 * 60 * 1000);
    const repository = new InMemoryVideoRepository([
      restoreVideo({
        id: id("0011"),
        title: "failed-recent",
        status: "failed",
        failureReason: "Transcription service unavailable",
        updatedAt: recent,
      }),
    ]);
    const queries = new InMemoryVideoQueries(repository);

    const entries = await queries.findNotificationFeedForUser("user-1", now);

    expect(entries).toHaveLength(1);
    expect(entries[0]?.status).toBe("failed");
    expect(entries[0]?.failureReason).toBe("Transcription service unavailable");
  });

  it("notification_feed_excludes_terminal_older_than_sixty_minutes", async () => {
    const now = new Date("2026-05-02T22:00:00.000Z");
    const old = new Date(now.getTime() - 90 * 60 * 1000);
    const repository = new InMemoryVideoRepository([
      restoreVideo({ id: id("0020"), title: "ready-old", status: "ready", updatedAt: old }),
      restoreVideo({ id: id("0021"), title: "failed-old", status: "failed", updatedAt: old }),
    ]);
    const queries = new InMemoryVideoQueries(repository);

    const entries = await queries.findNotificationFeedForUser("user-1", now);

    expect(entries).toHaveLength(0);
  });

  it("notification_feed_excludes_other_users", async () => {
    const repository = new InMemoryVideoRepository([
      restoreVideo({ id: id("0030"), title: "mine", status: "transcribing", userId: "user-1" }),
      restoreVideo({ id: id("0031"), title: "theirs", status: "transcribing", userId: "user-2" }),
    ]);
    const queries = new InMemoryVideoQueries(repository);

    const entries = await queries.findNotificationFeedForUser("user-1", new Date("2026-05-02T22:00:00.000Z"));

    expect(entries.map((entry) => entry.title)).toEqual(["mine"]);
  });
});

function makeVideo(userIdOrOriginalFilename: string, originalFilename?: string): Video {
  const userId = originalFilename === undefined ? "user-1" : userIdOrOriginalFilename;
  const filename = originalFilename ?? userIdOrOriginalFilename;
  return Video.create({
    userId,
    originalFilename: filename,
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: `/storage/${filename}`,
  });
}

type RestoreOverrides = {
  id: string;
  title: string;
  status: "validating" | "transcribing" | "summarizing" | "ready" | "failed";
  currentStage?: "validate" | "transcribe" | "summarize" | "done";
  thumbnailState?: "ready" | "placeholder";
  thumbnailPath?: string | null;
  updatedAt?: Date;
  uploadedAt?: Date;
  userId?: string;
  failureReason?: string | null;
};

function restoreVideo(overrides: RestoreOverrides): Video {
  return Video.restore({
    id: overrides.id,
    userId: overrides.userId ?? "user-1",
    originalFilename: `${overrides.title}.mp4`,
    title: overrides.title,
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: 30,
    containerFormat: "mp4",
    storagePath: `/storage/${overrides.title}.mp4`,
    thumbnailPath: overrides.thumbnailPath ?? null,
    thumbnailState: overrides.thumbnailState ?? "placeholder",
    status: overrides.status,
    failureReason: overrides.failureReason ?? null,
    uploadedAt: overrides.uploadedAt ?? new Date("2026-05-02T20:00:00.000Z"),
    updatedAt: overrides.updatedAt ?? new Date("2026-05-02T21:00:00.000Z"),
    currentStage: overrides.currentStage ?? "validate",
  });
}

function id(suffix: string): string {
  return `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa${suffix}`;
}
