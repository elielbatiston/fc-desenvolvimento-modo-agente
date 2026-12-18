import { describe, expect, it } from "vitest";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import type { GetVideoThumbnailUseCase } from "@/usecase/video/get-video-thumbnail.usecase";
import { GetThumbnailHandler } from "./get-thumbnail.handler";

const videoId = "11111111-1111-4111-8111-111111111111";

describe("GetThumbnailHandler", () => {
  it("returns_the_thumbnail_bytes_for_the_authenticated_user", async () => {
    const handler = new GetThumbnailHandler(
      new FakeGetVideoThumbnailUseCase() as unknown as GetVideoThumbnailUseCase,
    );

    const response = await handler.handle({
      method: "GET",
      path: `/media/thumbnails/${videoId}.jpg`,
      params: { filename: `${videoId}.jpg` },
      query: {},
      body: null,
      headers: {},
      user: { id: "user-1", isAdmin: false },
    });

    expect(response.status).toBe(200);
    expect(response.headers?.["content-type"]).toBe("image/jpeg");
    expect(response.body).toEqual(Buffer.from("jpg"));
  });

  it("requires_an_authenticated_user", async () => {
    const handler = new GetThumbnailHandler(
      new FakeGetVideoThumbnailUseCase() as unknown as GetVideoThumbnailUseCase,
    );

    await expect(
      handler.handle({
        method: "GET",
        path: `/media/thumbnails/${videoId}.jpg`,
        params: { filename: `${videoId}.jpg` },
        query: {},
        body: null,
        headers: {},
      }),
    ).rejects.toThrowError(UnauthenticatedError);
  });

  it("rejects_malformed_thumbnail_filenames", async () => {
    const handler = new GetThumbnailHandler(
      new FakeGetVideoThumbnailUseCase() as unknown as GetVideoThumbnailUseCase,
    );

    await expect(
      handler.handle({
        method: "GET",
        path: "/media/thumbnails/../../secret",
        params: { filename: "../../secret" },
        query: {},
        body: null,
        headers: {},
        user: { id: "user-1", isAdmin: false },
      }),
    ).rejects.toThrowError(InvalidInputError);
  });

});

class FakeGetVideoThumbnailUseCase implements Pick<GetVideoThumbnailUseCase, "execute"> {
  execute(input: { actorId: string; videoId: string }): Promise<{ bytes: Uint8Array }> {
    expect(input).toEqual({ actorId: "user-1", videoId });
    return Promise.resolve({ bytes: Buffer.from("jpg") });
  }
}
