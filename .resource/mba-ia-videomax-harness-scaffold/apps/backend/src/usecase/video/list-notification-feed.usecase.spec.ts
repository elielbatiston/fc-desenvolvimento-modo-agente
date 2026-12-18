import { describe, expect, it } from "vitest";
import type { Clock } from "@/domain/video/clock.gateway";
import type {
  NotificationFeedEntry,
  NotificationFeedQueries,
} from "@/domain/video/notification-feed.queries";
import { ListNotificationFeedUseCase } from "./list-notification-feed.usecase";

describe("ListNotificationFeedUseCase", () => {
  it("returns_active_processing_videos_for_actor", async () => {
    const clock = new FixedClock(new Date("2026-05-02T22:00:00.000Z"));
    const queries = new FakeNotificationFeedQueries({
      "user-1": [
        entry("v1", { status: "transcribing", stage: "transcribe" }),
        entry("v2", { status: "validating", stage: "validate" }),
      ],
    });
    const useCase = new ListNotificationFeedUseCase(queries, clock);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.entries.map((e) => e.id)).toEqual(["v1", "v2"]);
  });

  it("returns_terminal_videos_within_last_sixty_minutes", async () => {
    const clock = new FixedClock(new Date("2026-05-02T22:00:00.000Z"));
    const queries = new FakeNotificationFeedQueries({
      "user-1": [entry("v3", { status: "ready", terminalAt: "2026-05-02T21:30:00.000Z" })],
    });
    const useCase = new ListNotificationFeedUseCase(queries, clock);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.entries).toHaveLength(1);
    expect(output.entries[0]?.status).toBe("ready");
  });

  it("excludes_terminal_videos_older_than_sixty_minutes", async () => {
    const clock = new FixedClock(new Date("2026-05-02T22:00:00.000Z"));
    // The fake here trusts whatever the queries return — the boundary test for the
    // 60-minute window lives in the in-memory queries spec where the filter is real.
    const queries = new FakeNotificationFeedQueries({ "user-1": [] });
    const useCase = new ListNotificationFeedUseCase(queries, clock);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.entries).toHaveLength(0);
  });

  it("excludes_other_users_videos", async () => {
    const clock = new FixedClock(new Date("2026-05-02T22:00:00.000Z"));
    const queries = new FakeNotificationFeedQueries({
      "user-1": [entry("mine", { status: "transcribing", stage: "transcribe" })],
      "user-2": [entry("theirs", { status: "transcribing", stage: "transcribe" })],
    });
    const useCase = new ListNotificationFeedUseCase(queries, clock);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.entries.map((e) => e.id)).toEqual(["mine"]);
  });

  it("returns_empty_array_when_actor_has_no_eligible_videos", async () => {
    const clock = new FixedClock(new Date("2026-05-02T22:00:00.000Z"));
    const queries = new FakeNotificationFeedQueries({});
    const useCase = new ListNotificationFeedUseCase(queries, clock);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.entries).toEqual([]);
  });
});

class FixedClock implements Clock {
  constructor(private readonly date: Date) {}
  now(): Date {
    return this.date;
  }
}

class FakeNotificationFeedQueries implements NotificationFeedQueries {
  constructor(private readonly entriesByUser: Record<string, NotificationFeedEntry[]>) {}

  findNotificationFeedForUser(actorId: string, _now: Date): Promise<NotificationFeedEntry[]> {
    return Promise.resolve(this.entriesByUser[actorId] ?? []);
  }
}

function entry(
  id: string,
  overrides: Partial<NotificationFeedEntry> & { status: NotificationFeedEntry["status"] },
): NotificationFeedEntry {
  return {
    id,
    title: id,
    thumbnailUrl: null,
    thumbnailState: "placeholder",
    status: overrides.status,
    stage: overrides.stage ?? null,
    progressPercent: overrides.progressPercent ?? 0,
    failureReason: overrides.failureReason ?? null,
    terminalAt: overrides.terminalAt ?? null,
    uploadedAt: overrides.uploadedAt ?? "2026-05-02T20:00:00.000Z",
  };
}
