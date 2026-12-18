import type { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { HttpRoute } from "@/infra/http/types";
import type { CreateTagHandler } from "./create-tag.handler";
import type { DeleteTagHandler } from "./delete-tag.handler";
import type { ListMyTagsHandler } from "./list-my-tags.handler";
import type { RenameTagHandler } from "./rename-tag.handler";
import type { SetVideoTagsHandler } from "./set-video-tags.handler";

export type TagHttpDeps = {
  authMiddleware?: SessionAuthMiddleware;
  listMyTagsHandler?: ListMyTagsHandler;
  createTagHandler?: CreateTagHandler;
  renameTagHandler?: RenameTagHandler;
  deleteTagHandler?: DeleteTagHandler;
  setVideoTagsHandler?: SetVideoTagsHandler;
};

export const tagRoutes = (deps: TagHttpDeps): HttpRoute[] => {
  if (
    !deps.authMiddleware ||
    !deps.listMyTagsHandler ||
    !deps.createTagHandler ||
    !deps.renameTagHandler ||
    !deps.deleteTagHandler ||
    !deps.setVideoTagsHandler
  ) {
    return [];
  }
  return [
    {
      method: "GET",
      path: "/api/tags",
      handler: deps.listMyTagsHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "POST",
      path: "/api/tags",
      handler: deps.createTagHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "PATCH",
      path: "/api/tags/:id",
      handler: deps.renameTagHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "DELETE",
      path: "/api/tags/:id",
      handler: deps.deleteTagHandler,
      auth: deps.authMiddleware,
    },
    {
      method: "PUT",
      path: "/api/videos/:id/tags",
      handler: deps.setVideoTagsHandler,
      auth: deps.authMiddleware,
    },
  ];
};
