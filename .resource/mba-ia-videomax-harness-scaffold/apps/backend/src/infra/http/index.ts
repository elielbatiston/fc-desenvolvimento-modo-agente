import { adminRoutes, type AdminHttpDeps } from "./admin/admin.routes";
import { authRoutes, type AuthHttpDeps } from "./auth/auth.routes";
import { folderRoutes, type FolderHttpDeps } from "./folder/folder.routes";
import { helloRoutes, type HelloHttpDeps } from "./hello/hello.routes";
import { healthRoutes, type HealthHttpDeps } from "./health/health.routes";
import { mediaRoutes, type MediaHttpDeps } from "./media/media.routes";
import { pipelineRoutes, type PipelineHttpDeps } from "./pipeline/pipeline.routes";
import { preferencesRoutes, type UserPreferenceHttpDeps } from "./user-preference/preferences.routes";
import { tagRoutes, type TagHttpDeps } from "./tag/tag.routes";
import { videoRoutes, type VideoHttpDeps } from "./video/video.routes";
import type { HttpRoute } from "./types";

export type HttpDeps = AdminHttpDeps &
  AuthHttpDeps &
  FolderHttpDeps &
  HelloHttpDeps &
  HealthHttpDeps &
  MediaHttpDeps &
  VideoHttpDeps &
  PipelineHttpDeps &
  UserPreferenceHttpDeps &
  TagHttpDeps;

export const buildHttpRoutes = (deps: HttpDeps): HttpRoute[] => [
  ...healthRoutes(deps),
  ...authRoutes(deps),
  ...mediaRoutes(deps),
  ...pipelineRoutes(deps),
  ...tagRoutes(deps),
  ...videoRoutes(deps),
  ...folderRoutes(deps),
  ...preferencesRoutes(deps),
  ...adminRoutes(deps),
  ...helloRoutes(deps),
];
