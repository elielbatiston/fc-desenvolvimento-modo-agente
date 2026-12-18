import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { GetThumbnailHandler } from "./get-thumbnail.handler";
import type { StreamVideoHandler } from "./stream-video.handler";

export type MediaHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  getThumbnailHandler?: GetThumbnailHandler;
  streamVideoHandler?: StreamVideoHandler;
};

export const mediaRoutes = (deps: MediaHttpDeps): HttpRoute[] => {
  if (!deps.authMiddleware) return [];
  const routes: HttpRoute[] = [];
  if (deps.getThumbnailHandler) {
    routes.push({
      method: "GET",
      path: "/media/thumbnails/:filename",
      handler: deps.getThumbnailHandler,
      auth: deps.authMiddleware,
    });
  }
  if (deps.streamVideoHandler) {
    routes.push({
      method: "GET",
      path: "/media/videos/:id",
      handler: deps.streamVideoHandler,
      auth: deps.authMiddleware,
    });
  }
  return routes;
};
