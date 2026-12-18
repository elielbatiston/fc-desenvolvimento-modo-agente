import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

describe("thumbnail media route", () => {
  const originalBackendUrl = process.env["BACKEND_INTERNAL_URL"];

  afterEach(() => {
    if (originalBackendUrl === undefined) delete process.env["BACKEND_INTERNAL_URL"];
    else process.env["BACKEND_INTERNAL_URL"] = originalBackendUrl;
    vi.unstubAllGlobals();
  });

  it("proxies_thumbnail_bytes_from_the_backend_with_the_session_cookie", async () => {
    process.env["BACKEND_INTERNAL_URL"] = "http://backend.test";
    const fetch = vi.fn().mockResolvedValue(
      new Response(Buffer.from("jpg"), {
        headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=60" },
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetch);

    const response = await GET(
      new Request("http://web.test/media/thumbnails/video-1.jpg", {
        headers: { cookie: "session_token=test" },
      }),
      { params: Promise.resolve({ filename: "video-1.jpg" }) },
    );

    expect(fetch.mock.calls[0]?.[0]).toBe("http://backend.test/media/thumbnails/video-1.jpg");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      headers: { cookie: "session_token=test" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/jpeg");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(Buffer.from("jpg"));
  });
});
