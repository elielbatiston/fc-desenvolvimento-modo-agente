import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { GetPreferencesHandler } from "./get-preferences.handler";
import type { UpdateLibraryViewModeHandler } from "./update-library-view-mode.handler";

export type UserPreferenceHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  getPreferencesHandler?: GetPreferencesHandler;
  updateLibraryViewModeHandler?: UpdateLibraryViewModeHandler;
};

export const preferencesRoutes = (deps: UserPreferenceHttpDeps): HttpRoute[] => {
  if (!deps.authMiddleware || !deps.getPreferencesHandler || !deps.updateLibraryViewModeHandler) return [];
  return [
    {
      method: "GET",
      path: "/api/users/me/preferences",
      handler: deps.getPreferencesHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "PATCH",
      path: "/api/users/me/preferences",
      handler: deps.updateLibraryViewModeHandler,
      auth: deps.authMiddleware,
    },
  ];
};
