import { describe, expect, it } from "vitest";
import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { CreateFolderHandler } from "./create-folder.handler";
import type { DeleteFolderHandler } from "./delete-folder.handler";
import type { ListFoldersHandler } from "./list-folders.handler";
import type { RenameFolderHandler } from "./rename-folder.handler";
import { folderRoutes } from "./folder.routes";

describe("folderRoutes", () => {
  it("registers_authenticated_folder_routes", () => {
    const routes = folderRoutes({
      authMiddleware: new FakeSessionAuthMiddleware() as unknown as SessionAuthMiddleware,
      listFoldersHandler: new FakeHandler() as unknown as ListFoldersHandler,
      createFolderHandler: new FakeHandler() as unknown as CreateFolderHandler,
      renameFolderHandler: new FakeHandler() as unknown as RenameFolderHandler,
      deleteFolderHandler: new FakeHandler() as unknown as DeleteFolderHandler,
    });

    expect(routes).toMatchObject([
      { method: "GET", path: "/api/folders" },
      { method: "POST", path: "/api/folders" },
      { method: "PATCH", path: "/api/folders/:id" },
      { method: "DELETE", path: "/api/folders/:id" },
    ]);
  });

  it("returns_no_routes_when_dependencies_are_missing", () => {
    expect(folderRoutes({})).toEqual([]);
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
