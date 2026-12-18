import { describe, expect, it } from "vitest";
import type { NotificationFeedEntry } from "./notifications-api";
import { mergeFeed, NotificationFeedModel } from "./notifications-feed";
import type { UploadQueueItem } from "./upload-queue";

describe("notifications-feed", () => {
  it("merges_in_flight_upload_with_server_entry_by_video_id", () => {
    const upload: UploadQueueItem = makeUpload("upload-1", { name: "Lecture.mp4", size: 1000 }, 500);
    const serverEntry: NotificationFeedEntry = makeEntry("video-1", "validating");

    const snapshot = mergeFeed({
      serverEntries: [serverEntry],
      uploadItems: [upload],
      uploadVideoIds: new Map([["upload-1", "video-1"]]),
      dismissedIds: new Set(),
    });

    expect(snapshot.items).toHaveLength(1);
    expect(snapshot.items[0]?.id).toBe("video-1");
    expect(snapshot.items[0]?.status).toBe("validating");
  });

  it("sorts_by_recency_active_first_then_terminals", () => {
    const snapshot = mergeFeed({
      serverEntries: [
        makeEntry("ready-old", "ready", {
          terminalAt: "2026-05-02T20:00:00.000Z",
          uploadedAt: "2026-05-02T19:00:00.000Z",
        }),
        makeEntry("ready-new", "ready", {
          terminalAt: "2026-05-02T21:30:00.000Z",
          uploadedAt: "2026-05-02T20:30:00.000Z",
        }),
        makeEntry("transcribing-newest", "transcribing", { uploadedAt: "2026-05-02T22:00:00.000Z" }),
        makeEntry("validating-older", "validating", { uploadedAt: "2026-05-02T21:00:00.000Z" }),
      ],
      uploadItems: [],
      uploadVideoIds: new Map(),
      dismissedIds: new Set(),
    });

    expect(snapshot.items.map((i) => i.id)).toEqual([
      "transcribing-newest",
      "validating-older",
      "ready-new",
      "ready-old",
    ]);
    expect(snapshot.activeCount).toBe(2);
  });

  it("filters_dismissed_terminal_entries", () => {
    const snapshot = mergeFeed({
      serverEntries: [
        makeEntry("ready-1", "ready", { terminalAt: "2026-05-02T21:30:00.000Z" }),
        makeEntry("failed-1", "failed", { terminalAt: "2026-05-02T21:40:00.000Z" }),
      ],
      uploadItems: [],
      uploadVideoIds: new Map(),
      dismissedIds: new Set(["ready-1"]),
    });

    expect(snapshot.items.map((i) => i.id)).toEqual(["failed-1"]);
  });

  it("does_not_filter_active_entries_even_when_dismissed_id_matches", () => {
    const snapshot = mergeFeed({
      serverEntries: [makeEntry("v-active", "transcribing")],
      uploadItems: [],
      uploadVideoIds: new Map(),
      dismissedIds: new Set(["v-active"]),
    });

    expect(snapshot.items.map((i) => i.id)).toEqual(["v-active"]);
  });

  it("model_emits_snapshots_to_subscribers", () => {
    const model = new NotificationFeedModel();
    const seen: number[] = [];
    const unsubscribe = model.subscribe((snapshot) => seen.push(snapshot.items.length));

    model.setServerEntries([makeEntry("v-1", "validating")]);
    unsubscribe();
    model.setServerEntries([
      makeEntry("v-1", "validating"),
      makeEntry("v-2", "transcribing"),
    ]);

    expect(seen).toEqual([0, 1]);
  });
});

function makeEntry(
  id: string,
  status: NotificationFeedEntry["status"],
  overrides: Partial<NotificationFeedEntry> = {},
): NotificationFeedEntry {
  return {
    id,
    title: id,
    thumbnailUrl: overrides.thumbnailUrl ?? null,
    thumbnailState: overrides.thumbnailState ?? "placeholder",
    status,
    stage: overrides.stage ?? (status === "ready" || status === "failed" ? null : status === "validating" ? "validate" : status === "transcribing" ? "transcribe" : "summarize"),
    progressPercent: overrides.progressPercent ?? (status === "ready" ? 100 : 0),
    failureReason: overrides.failureReason ?? (status === "failed" ? "Transcription service unavailable" : null),
    terminalAt: overrides.terminalAt ?? null,
    uploadedAt: overrides.uploadedAt ?? "2026-05-02T20:00:00.000Z",
  };
}

function makeUpload(id: string, file: { name: string; size: number }, loaded: number): UploadQueueItem {
  return {
    id,
    file,
    status: "uploading",
    loadedBytes: loaded,
    totalBytes: file.size,
    message: null,
  };
}
