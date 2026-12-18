import { describe, expect, it } from "vitest";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import { mediaRoutes } from "./media.routes";
import type { GetThumbnailHandler } from "./get-thumbnail.handler";
import type { StreamVideoHandler } from "./stream-video.handler";

describe("mediaRoutes", () => {
  it("registers_authenticated_thumbnail_route", () => {
    const routes = mediaRoutes({
      authMiddleware: { resolve: () => Promise.resolve(undefined) } as unknown as SessionAuthMiddleware,
      getThumbnailHandler: new FakeHandler() as unknown as GetThumbnailHandler,
    });

    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({
      method: "GET",
      path: "/media/thumbnails/:filename",
    });
    expect(routes[0]?.auth).toBeDefined();
  });

  it("video_stream_route_registered_under_media_prefix", () => {
    const routes = mediaRoutes({
      authMiddleware: { resolve: () => Promise.resolve(undefined) } as unknown as SessionAuthMiddleware,
      streamVideoHandler: new FakeHandler() as unknown as StreamVideoHandler,
    });

    expect(routes).toContainEqual(
      expect.objectContaining({ method: "GET", path: "/media/videos/:id" }),
    );
  });
});

class FakeHandler {
  handle(_req: HttpRequest): Promise<HttpResponse> {
    return Promise.resolve({ status: 200 });
  }
}
