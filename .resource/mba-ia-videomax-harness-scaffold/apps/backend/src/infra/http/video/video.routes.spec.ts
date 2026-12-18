import { describe, expect, it } from "vitest";
import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { DeleteVideoHandler } from "./delete-video.handler";
import type { GetSummaryHandler } from "./get-summary.handler";
import type { GetTranscriptionHandler } from "./get-transcription.handler";
import type { ListMyVideosHandler } from "./list-my-videos.handler";
import type { ListNotificationFeedHandler } from "./list-notification-feed.handler";
import type { UpdateVideoHandler } from "./update-video.handler";
import type { UploadVideoHandler } from "./upload-video.handler";
import { videoRoutes } from "./video.routes";

describe("videoRoutes", () => {
  it("registers_authenticated_upload_and_list_routes", () => {
    const routes = videoRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      deleteVideoHandler: new FakeHandler() as unknown as DeleteVideoHandler,
      listMyVideosHandler: new FakeHandler() as unknown as ListMyVideosHandler,
      updateVideoHandler: new FakeHandler() as unknown as UpdateVideoHandler,
      uploadVideoHandler: new FakeHandler() as unknown as UploadVideoHandler,
      maxVideoBytes: 10,
    });

    expect(routes).toMatchObject([
      { method: "GET", path: "/api/videos" },
      { method: "PATCH", path: "/api/videos/:id" },
      { method: "DELETE", path: "/api/videos/:id" },
      { method: "POST", path: "/api/videos/upload", multipart: true, maxBodyBytes: 10 },
    ]);
  });

  it("registers_notification_feed_route_when_handler_present", () => {
    const routes = videoRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      deleteVideoHandler: new FakeHandler() as unknown as DeleteVideoHandler,
      listMyVideosHandler: new FakeHandler() as unknown as ListMyVideosHandler,
      listNotificationFeedHandler: new FakeHandler() as unknown as ListNotificationFeedHandler,
      updateVideoHandler: new FakeHandler() as unknown as UpdateVideoHandler,
      uploadVideoHandler: new FakeHandler() as unknown as UploadVideoHandler,
      maxVideoBytes: 10,
    });

    const paths = routes.map((route) => `${route.method} ${route.path}`);
    expect(paths).toContain("GET /api/videos/notifications");
    // The notification feed route must come before /api/videos/:id matchers so the
    // path segment "notifications" is not interpreted as a video id.
    const notifIndex = paths.indexOf("GET /api/videos/notifications");
    const patchIndex = paths.indexOf("PATCH /api/videos/:id");
    expect(notifIndex).toBeGreaterThan(-1);
    expect(notifIndex).toBeLessThan(patchIndex);
  });

  it("transcription_route_registered_under_video_prefix", () => {
    const routes = videoRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      deleteVideoHandler: new FakeHandler() as unknown as DeleteVideoHandler,
      listMyVideosHandler: new FakeHandler() as unknown as ListMyVideosHandler,
      updateVideoHandler: new FakeHandler() as unknown as UpdateVideoHandler,
      uploadVideoHandler: new FakeHandler() as unknown as UploadVideoHandler,
      getTranscriptionHandler: new FakeHandler() as unknown as GetTranscriptionHandler,
      maxVideoBytes: 10,
    });

    expect(routes).toContainEqual(
      expect.objectContaining({
        method: "GET",
        path: "/api/videos/:id/transcription",
      }),
    );
  });

  it("summary_route_registered_under_video_prefix", () => {
    const routes = videoRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      deleteVideoHandler: new FakeHandler() as unknown as DeleteVideoHandler,
      listMyVideosHandler: new FakeHandler() as unknown as ListMyVideosHandler,
      updateVideoHandler: new FakeHandler() as unknown as UpdateVideoHandler,
      uploadVideoHandler: new FakeHandler() as unknown as UploadVideoHandler,
      getSummaryHandler: new FakeHandler() as unknown as GetSummaryHandler,
      maxVideoBytes: 10,
    });

    expect(routes).toContainEqual(
      expect.objectContaining({
        method: "GET",
        path: "/api/videos/:id/summary",
      }),
    );
  });
});

class FakeHandler {
  handle(_req: HttpRequest): Promise<HttpResponse> {
    return Promise.resolve({ status: 200, body: {} });
  }
}

class FakeSessionAuthMiddleware {
  resolve(_req: HttpRequest): Promise<{ id: string; isAdmin: boolean }> {
    return Promise.resolve({ id: "user-1", isAdmin: false });
  }
}
