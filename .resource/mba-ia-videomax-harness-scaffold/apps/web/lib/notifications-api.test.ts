import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchNotificationFeed } from "./notifications-api";

describe("notifications-api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetch_returns_parsed_entries", async () => {
    vi.stubGlobal("window", {} as unknown);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            entries: [
              {
                id: "v1",
                title: "T",
                thumbnailUrl: null,
                thumbnailState: "placeholder",
                status: "transcribing",
                stage: "transcribe",
                progressPercent: 0,
                failureReason: null,
                terminalAt: null,
                uploadedAt: "2026-05-02T22:00:00.000Z",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const result = await fetchNotificationFeed();

    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]?.id).toBe("v1");
  });

  it("fetch_returns_empty_entries_on_unauthenticated", async () => {
    vi.stubGlobal("window", {} as unknown);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ code: "unauthenticated" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const result = await fetchNotificationFeed();

    expect(result.entries).toEqual([]);
  });
});
