import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assignVideoToFolder,
  deleteVideo,
  listVideos,
  listVideosForCookie,
  renameVideo,
} from "./videos-api";

describe("videos-api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("list_attaches_sort_query_parameter", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ videos: [] }));
    vi.stubGlobal("fetch", fetch);

    await listVideosForCookie("session_token=test", "oldest");

    expect(String(fetch.mock.calls[0]?.[0])).toContain("sort=oldest");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ headers: { cookie: "session_token=test" } });
  });

  it("list_attaches_tags_query_parameter", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ videos: [] }));
    vi.stubGlobal("fetch", fetch);

    await listVideosForCookie("session_token=test", "recent", { tagIds: ["tag-1", "tag-2"] });

    expect(String(fetch.mock.calls[0]?.[0])).toContain("tags=tag-1%2Ctag-2");
  });

  it("list_attaches_folder_id_query_parameter", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ videos: [] }));
    vi.stubGlobal("fetch", fetch);

    await listVideosForCookie("session_token=test", "recent", { folderId: "folder-A" });

    expect(String(fetch.mock.calls[0]?.[0])).toContain("folderId=folder-A");
  });

  it("rename_sends_patch_with_title_only", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ video: { id: "video-1", title: "New", description: "", updatedAt: "now" } }));
    vi.stubGlobal("fetch", fetch);

    await renameVideo("video-1", "New");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/videos/video-1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ title: "New" }),
    });
  });

  it("delete_sends_delete_request", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);

    await deleteVideo("video-1");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/videos/video-1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE" });
  });

  it("list_attaches_folder_id_query_parameter", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ videos: [] }));
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("window", { location: { origin: "http://localhost" } });

    await listVideos("recent", { folderId: "folder-1" });

    expect(String(fetch.mock.calls[0]?.[0])).toContain("folderId=folder-1");
  });

  it("list_attaches_tags_query_parameter_in_browser", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ videos: [] }));
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("window", { location: { origin: "http://localhost" } });

    await listVideos("recent", { tagIds: ["tag-1"] });

    expect(String(fetch.mock.calls[0]?.[0])).toContain("tags=tag-1");
  });

  it("assign_to_folder_sends_patch_with_folder_id", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        video: {
          id: "video-1",
          title: "Lecture",
          description: "",
          folderId: "folder-1",
          updatedAt: "now",
        },
      }),
    );
    vi.stubGlobal("fetch", fetch);

    await assignVideoToFolder("video-1", "folder-1");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/videos/video-1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ folderId: "folder-1" }),
    });
  });

  it("unfile_sends_patch_with_null_folder_id", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        video: {
          id: "video-1",
          title: "Lecture",
          description: "",
          folderId: null,
          updatedAt: "now",
        },
      }),
    );
    vi.stubGlobal("fetch", fetch);

    await assignVideoToFolder("video-1", null);

    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ folderId: null }),
    });
  });
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" }, status: 200 });
}
