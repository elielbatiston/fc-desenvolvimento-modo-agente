import { describe, expect, it } from "vitest";
import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { GetPreferencesHandler } from "./get-preferences.handler";
import type { UpdateLibraryViewModeHandler } from "./update-library-view-mode.handler";
import { preferencesRoutes } from "./preferences.routes";

describe("preferencesRoutes", () => {
  it("registers_authenticated_get_and_patch_preferences_routes", () => {
    const routes = preferencesRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      getPreferencesHandler: new FakeHandler() as unknown as GetPreferencesHandler,
      updateLibraryViewModeHandler: new FakeHandler() as unknown as UpdateLibraryViewModeHandler,
    });

    expect(routes).toMatchObject([
      { method: "GET", path: "/api/users/me/preferences" },
      { method: "PATCH", path: "/api/users/me/preferences" },
    ]);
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
