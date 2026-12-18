import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { GetProcessingStatusHandler } from "./get-processing-status.handler";
import type { RetryFailedVideoHandler } from "./retry-failed-video.handler";

export type PipelineHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  getProcessingStatusHandler?: GetProcessingStatusHandler;
  retryFailedVideoHandler?: RetryFailedVideoHandler;
};

export const pipelineRoutes = (deps: PipelineHttpDeps): HttpRoute[] => {
  if (!deps.authMiddleware) return [];
  const routes: HttpRoute[] = [];
  if (deps.getProcessingStatusHandler) {
    routes.push({
      method: "GET",
      path: "/api/videos/:id/processing-status",
      handler: deps.getProcessingStatusHandler,
      auth: deps.authMiddleware,
    });
  }
  if (deps.retryFailedVideoHandler) {
    routes.push({
      method: "POST",
      path: "/api/videos/:id/retry",
      handler: deps.retryFailedVideoHandler,
      auth: deps.authMiddleware,
    });
  }
  return routes;
};
