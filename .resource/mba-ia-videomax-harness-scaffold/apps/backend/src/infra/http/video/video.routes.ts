import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { DeleteVideoHandler } from "./delete-video.handler";
import type { GetSummaryHandler } from "./get-summary.handler";
import type { GetTranscriptionHandler } from "./get-transcription.handler";
import type { ListMyVideosHandler } from "./list-my-videos.handler";
import type { ListNotificationFeedHandler } from "./list-notification-feed.handler";
import type { UpdateVideoHandler } from "./update-video.handler";
import type { UploadVideoHandler } from "./upload-video.handler";

export type VideoHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  uploadVideoHandler?: UploadVideoHandler;
  listMyVideosHandler?: ListMyVideosHandler;
  listNotificationFeedHandler?: ListNotificationFeedHandler;
  updateVideoHandler?: UpdateVideoHandler;
  deleteVideoHandler?: DeleteVideoHandler;
  getTranscriptionHandler?: GetTranscriptionHandler;
  getSummaryHandler?: GetSummaryHandler;
  maxVideoBytes?: number;
};

export const videoRoutes = (deps: VideoHttpDeps): HttpRoute[] => {
  if (
    !deps.authMiddleware ||
    !deps.uploadVideoHandler ||
    !deps.listMyVideosHandler ||
    !deps.updateVideoHandler ||
    !deps.deleteVideoHandler
  ) {
    return [];
  }
  const uploadRoute: HttpRoute = {
    method: "POST",
    path: "/api/videos/upload",
    handler: deps.uploadVideoHandler,
    auth: deps.authMiddleware,
    multipart: true,
  };
  if (deps.maxVideoBytes !== undefined) uploadRoute.maxBodyBytes = deps.maxVideoBytes;

  const routes: HttpRoute[] = [
    {
      method: "GET",
      path: "/api/videos",
      handler: deps.listMyVideosHandler,
      auth: deps.authMiddleware,
    },
  ];
  if (deps.listNotificationFeedHandler) {
    routes.push({
      method: "GET",
      path: "/api/videos/notifications",
      handler: deps.listNotificationFeedHandler,
      auth: deps.authMiddleware,
    });
  }
  routes.push(
    {
      method: "PATCH",
      path: "/api/videos/:id",
      handler: deps.updateVideoHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "DELETE",
      path: "/api/videos/:id",
      handler: deps.deleteVideoHandler,
      auth: deps.authMiddleware,
    },
    uploadRoute,
  );
  if (deps.getTranscriptionHandler) {
    routes.push({
      method: "GET",
      path: "/api/videos/:id/transcription",
      handler: deps.getTranscriptionHandler,
      auth: deps.authMiddleware,
    });
  }
  if (deps.getSummaryHandler) {
    routes.push({
      method: "GET",
      path: "/api/videos/:id/summary",
      handler: deps.getSummaryHandler,
      auth: deps.authMiddleware,
    });
  }
  return routes;
};
