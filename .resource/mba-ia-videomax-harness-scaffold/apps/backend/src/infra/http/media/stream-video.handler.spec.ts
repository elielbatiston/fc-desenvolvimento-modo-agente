import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { RangeNotSatisfiableError } from "@/domain/video/errors";
import type { StreamVideoUseCase } from "@/usecase/video/stream-video.usecase";
import type { StreamVideoOutput } from "@/usecase/video/stream-video.dto";
import type { HttpRequest } from "@/infra/http/types";
import { StreamVideoHandler } from "./stream-video.handler";

const videoId = "11111111-1111-4111-8111-111111111111";

describe("StreamVideoHandler", () => {
  it("requires_authenticated_session", async () => {
    const handler = makeHandler({ totalSize: 10 });
    await expect(handler.handle(makeRequest({}))).rejects.toMatchObject({ status: 401 });
  });

  it("returns_full_body_with_200_when_no_range_header", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 100, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    const response = await handler.handle(makeRequest({ authenticated: true }));

    expect(response.status).toBe(200);
    expect(response.headers?.["accept-ranges"]).toBe("bytes");
    expect(response.headers?.["content-type"]).toBe("video/mp4");
    expect(response.headers?.["content-length"]).toBe("100");
    expect(fakeUseCase.lastRange).toEqual({ start: 0, end: 99 });
  });

  it("returns_partial_content_with_206_for_valid_range", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 2048, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    const response = await handler.handle(
      makeRequest({ authenticated: true, range: "bytes=0-1023" }),
    );

    expect(response.status).toBe(206);
    expect(response.headers?.["accept-ranges"]).toBe("bytes");
    expect(response.headers?.["content-range"]).toBe("bytes 0-1023/2048");
    expect(response.headers?.["content-length"]).toBe("1024");
    expect(fakeUseCase.lastRange).toEqual({ start: 0, end: 1023 });
  });

  it("supports_open_ended_range_to_end_of_file", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 1000, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    const response = await handler.handle(
      makeRequest({ authenticated: true, range: "bytes=512-" }),
    );

    expect(response.status).toBe(206);
    expect(response.headers?.["content-range"]).toBe("bytes 512-999/1000");
    expect(response.headers?.["content-length"]).toBe("488");
  });

  it("rejects_malformed_range_with_416", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 1000, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    await expect(
      handler.handle(makeRequest({ authenticated: true, range: "bytes=oops" })),
    ).rejects.toThrowError(RangeNotSatisfiableError);
  });

  it("rejects_multi_range_with_416", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 1000, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    await expect(
      handler.handle(makeRequest({ authenticated: true, range: "bytes=0-499,1000-1499" })),
    ).rejects.toThrowError(RangeNotSatisfiableError);
  });

  it("rejects_out_of_bounds_range_with_416", async () => {
    const fakeUseCase = new FakeStreamUseCase({ totalSize: 1000, contentType: "video/mp4" });
    const handler = new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);

    await expect(
      handler.handle(makeRequest({ authenticated: true, range: "bytes=1010-1100" })),
    ).rejects.toThrowError(RangeNotSatisfiableError);
  });
});

function makeHandler(opts: { totalSize: number }): StreamVideoHandler {
  const fakeUseCase = new FakeStreamUseCase({ totalSize: opts.totalSize, contentType: "video/mp4" });
  return new StreamVideoHandler(fakeUseCase as unknown as StreamVideoUseCase);
}

function makeRequest(input: { authenticated?: boolean; range?: string }): HttpRequest {
  const headers: Record<string, string | string[] | undefined> = {};
  if (input.range) headers["range"] = input.range;
  const req: HttpRequest = {
    method: "GET",
    path: `/media/videos/${videoId}`,
    params: { id: videoId },
    query: {},
    body: null,
    headers,
  };
  if (input.authenticated) req.user = { id: "user-1", isAdmin: false };
  return req;
}

class FakeStreamUseCase {
  lastRange: { start: number; end: number } | null = null;

  constructor(private readonly opts: { totalSize: number; contentType: string }) {}

  execute(_input: { actorId: string; videoId: string }): Promise<StreamVideoOutput> {
    return Promise.resolve({
      totalSize: this.opts.totalSize,
      contentType: this.opts.contentType,
      openRange: (start: number, end: number) => {
        this.lastRange = { start, end };
        return Readable.from(Buffer.alloc(end - start + 1, 1));
      },
    });
  }
}
