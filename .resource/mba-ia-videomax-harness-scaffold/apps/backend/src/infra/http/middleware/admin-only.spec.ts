import { describe, expect, it } from "vitest";
import type { HttpRequest } from "@/infra/http/types";
import type { SessionAuthMiddleware } from "./auth";
import { AdminOnlyMiddleware } from "./admin-only";

describe("AdminOnlyMiddleware", () => {
  it("passes_through_for_admin_user", async () => {
    const middleware = new AdminOnlyMiddleware(
      new FakeSession({ id: "admin-1", isAdmin: true }) as unknown as SessionAuthMiddleware,
    );
    await expect(middleware.resolve(buildReq())).resolves.toEqual({
      id: "admin-1",
      isAdmin: true,
    });
  });

  it("returns_404_for_non_admin_user", async () => {
    const middleware = new AdminOnlyMiddleware(
      new FakeSession({ id: "user-1", isAdmin: false }) as unknown as SessionAuthMiddleware,
    );
    await expect(middleware.resolve(buildReq())).rejects.toMatchObject({
      code: "not_found",
      status: 404,
      message: "Not found",
    });
  });

  it("returns_404_for_anonymous_user", async () => {
    const middleware = new AdminOnlyMiddleware(
      new FakeSession(undefined) as unknown as SessionAuthMiddleware,
    );
    await expect(middleware.resolve(buildReq())).rejects.toMatchObject({ code: "not_found" });
  });
});

class FakeSession {
  constructor(private readonly user: { id: string; isAdmin: boolean } | undefined) {}

  resolve(_req: HttpRequest): Promise<{ id: string; isAdmin: boolean } | undefined> {
    return Promise.resolve(this.user);
  }
}

function buildReq(): HttpRequest {
  return {
    method: "GET",
    path: "/api/admin/metrics",
    params: {},
    query: {},
    body: null,
    headers: {},
  };
}
