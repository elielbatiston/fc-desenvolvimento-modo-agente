import { afterEach, describe, expect, it, vi } from "vitest";
import { createTag, deleteTag, listTags, listTagsForCookie, renameTag, setVideoTags } from "./tags-api";

describe("tags-api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("list_tags_includes_usage_count", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(jsonResponse({ tags: [{ id: "t1", name: "lecture", usageCount: 4 }] }));
    vi.stubGlobal("fetch", fetch);

    const tags = await listTags();

    expect(tags).toEqual([{ id: "t1", name: "lecture", usageCount: 4 }]);
  });

  it("list_tags_for_cookie_forwards_cookie_header", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ tags: [] }));
    vi.stubGlobal("fetch", fetch);

    await listTagsForCookie("session_token=abc");

    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ headers: { cookie: "session_token=abc" } });
  });

  it("create_tag_sends_post_with_name", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(jsonResponse({ tag: { id: "t1", name: "lecture", usageCount: 0 } }, 201));
    vi.stubGlobal("fetch", fetch);

    const tag = await createTag("lecture");

    expect(tag.name).toBe("lecture");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ name: "lecture" }),
    });
  });

  it("rename_tag_sends_patch_with_name", async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse({ tag: { id: "t1", name: "lectures" } }));
    vi.stubGlobal("fetch", fetch);

    const tag = await renameTag("t1", "lectures");

    expect(tag.name).toBe("lectures");
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/tags/t1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ name: "lectures" }),
    });
  });

  it("delete_tag_sends_delete_request", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);

    await deleteTag("t1");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/tags/t1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE" });
  });

  it("set_video_tags_sends_put_with_resolved_buckets", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({ tags: [{ id: "t1", name: "lecture" }] }),
    );
    vi.stubGlobal("fetch", fetch);

    await setVideoTags("video-1", ["t1"], ["fresh"]);

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/videos/video-1/tags");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify({ tagIds: ["t1"], newTagNames: ["fresh"] }),
    });
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}
