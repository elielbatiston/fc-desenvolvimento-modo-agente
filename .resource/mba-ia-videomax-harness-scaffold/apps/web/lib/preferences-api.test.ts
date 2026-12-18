import { afterEach, describe, expect, it, vi } from "vitest";
import { getPreferencesForCookie, updateLibraryViewMode } from "./preferences-api";

describe("preferences-api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("get_preferences_returns_default_grid_for_new_user", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 404 })));

    await expect(getPreferencesForCookie("session_token=test")).resolves.toEqual({ libraryViewMode: "grid" });
  });

  it("update_preferences_sends_patch_with_view_mode", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ preferences: { libraryViewMode: "list" } }), {
        headers: { "content-type": "application/json" },
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetch);

    await updateLibraryViewMode("list");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/users/me/preferences");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ libraryViewMode: "list" }),
    });
  });
});
