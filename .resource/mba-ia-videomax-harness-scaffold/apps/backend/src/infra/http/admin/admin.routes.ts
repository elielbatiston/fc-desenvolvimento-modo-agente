import type { AdminOnlyMiddleware } from "@/infra/http/middleware/admin-only";
import type { HttpRoute } from "@/infra/http/types";
import type { GetAdminMetricsHandler } from "./get-admin-metrics.handler";
import type { ListAdminUsersHandler } from "./list-admin-users.handler";
import type { SuspendUserHandler } from "./suspend-user.handler";
import type { ReactivateUserHandler } from "./reactivate-user.handler";
import type { DeleteUserHandler } from "./delete-user.handler";

export type AdminHttpDeps = {
  adminOnlyMiddleware?: AdminOnlyMiddleware;
  getAdminMetricsHandler?: GetAdminMetricsHandler;
  listAdminUsersHandler?: ListAdminUsersHandler;
  suspendUserHandler?: SuspendUserHandler;
  reactivateUserHandler?: ReactivateUserHandler;
  deleteUserHandler?: DeleteUserHandler;
};

export const adminRoutes = (deps: AdminHttpDeps): HttpRoute[] => {
  const middleware = deps.adminOnlyMiddleware;
  if (
    !middleware ||
    !deps.getAdminMetricsHandler ||
    !deps.listAdminUsersHandler ||
    !deps.suspendUserHandler ||
    !deps.reactivateUserHandler ||
    !deps.deleteUserHandler
  ) {
    return [];
  }

  return [
    {
      method: "GET",
      path: "/api/admin/metrics",
      handler: deps.getAdminMetricsHandler,
      auth: middleware,
    },
    {
      method: "GET",
      path: "/api/admin/users",
      handler: deps.listAdminUsersHandler,
      auth: middleware,
    },
    {
      method: "POST",
      path: "/api/admin/users/:id/suspend",
      handler: deps.suspendUserHandler,
      auth: middleware,
    },
    {
      method: "POST",
      path: "/api/admin/users/:id/reactivate",
      handler: deps.reactivateUserHandler,
      auth: middleware,
    },
    {
      method: "DELETE",
      path: "/api/admin/users/:id",
      handler: deps.deleteUserHandler,
      auth: middleware,
    },
  ];
};
