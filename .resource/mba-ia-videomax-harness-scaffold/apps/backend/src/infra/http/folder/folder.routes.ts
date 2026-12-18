import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { CreateFolderHandler } from "./create-folder.handler";
import type { DeleteFolderHandler } from "./delete-folder.handler";
import type { ListFoldersHandler } from "./list-folders.handler";
import type { RenameFolderHandler } from "./rename-folder.handler";

export type FolderHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  listFoldersHandler?: ListFoldersHandler;
  createFolderHandler?: CreateFolderHandler;
  renameFolderHandler?: RenameFolderHandler;
  deleteFolderHandler?: DeleteFolderHandler;
};

export const folderRoutes = (deps: FolderHttpDeps): HttpRoute[] => {
  if (
    !deps.authMiddleware ||
    !deps.listFoldersHandler ||
    !deps.createFolderHandler ||
    !deps.renameFolderHandler ||
    !deps.deleteFolderHandler
  ) {
    return [];
  }
  return [
    {
      method: "GET",
      path: "/api/folders",
      handler: deps.listFoldersHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "POST",
      path: "/api/folders",
      handler: deps.createFolderHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "PATCH",
      path: "/api/folders/:id",
      handler: deps.renameFolderHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "DELETE",
      path: "/api/folders/:id",
      handler: deps.deleteFolderHandler,
      auth: deps.authMiddleware,
    },
  ];
};
