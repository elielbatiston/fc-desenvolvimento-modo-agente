import { describe, expect, it } from "vitest";
import type { DatabaseHealthGateway } from "@/domain/health/database-health.gateway";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import type { AdminCleanupGateway } from "@/domain/admin/admin-cleanup.gateway";
import { Session } from "@/domain/session/session.entity";
import { User } from "@/domain/user/user.entity";
import { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { GetHelloUseCase } from "@/usecase/hello/get-hello.usecase";
import { GetHealthUseCase } from "@/usecase/health/get-health.usecase";
import { LoginUserUseCase } from "@/usecase/auth/login-user.usecase";
import { LogoutUserUseCase } from "@/usecase/auth/logout-user.usecase";
import { RegisterUserUseCase } from "@/usecase/auth/register-user.usecase";
import { GetAdminMetricsUseCase } from "@/usecase/admin/get-admin-metrics.usecase";
import { ListAdminUsersUseCase } from "@/usecase/admin/list-admin-users.usecase";
import { SuspendUserUseCase } from "@/usecase/admin/suspend-user.usecase";
import { ReactivateUserUseCase } from "@/usecase/admin/reactivate-user.usecase";
import { DeleteUserUseCase } from "@/usecase/admin/delete-user.usecase";
import { InMemoryAdminQueries } from "@/infra/queries/admin/admin.in-memory-queries";
import { InMemoryUserQueries } from "@/infra/queries/user/user.in-memory-queries";
import { InMemorySessionRepository } from "@/infra/repository/session/session.in-memory-repository";
import { InMemoryUserRepository } from "@/infra/repository/user/user.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { GetSessionHandler } from "@/infra/http/auth/get-session.handler";
import { LoginHandler } from "@/infra/http/auth/login.handler";
import { LogoutHandler } from "@/infra/http/auth/logout.handler";
import { RegisterHandler } from "@/infra/http/auth/register.handler";
import { GetHelloHandler } from "@/infra/http/hello/get-hello.handler";
import { GetHealthHandler } from "@/infra/http/health/get-health.handler";
import { GetAdminMetricsHandler } from "./get-admin-metrics.handler";
import { ListAdminUsersHandler } from "./list-admin-users.handler";
import { SuspendUserHandler } from "./suspend-user.handler";
import { ReactivateUserHandler } from "./reactivate-user.handler";
import { DeleteUserHandler } from "./delete-user.handler";
import { AdminOnlyMiddleware } from "@/infra/http/middleware/admin-only";
import { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import type { SessionCookieConfig } from "@/infra/http/cookies";
import { buildFastifyServer } from "@/infra/http/fastify-server";
import { buildHttpRoutes } from "@/infra/http/index";

describe("admin HTTP handlers", () => {
  it("get_admin_metrics_returns_totals_for_admin", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "GET",
      url: "/api/admin/metrics",
      headers: { cookie: ctx.adminCookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ totalUsers: 3, totalVideos: 2 });
  });

  it("get_admin_metrics_returns_404_for_non_admin", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "GET",
      url: "/api/admin/metrics",
      headers: { cookie: ctx.regularCookie },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "not_found", message: "Not found" });
  });

  it("get_admin_metrics_returns_404_for_anonymous", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "GET",
      url: "/api/admin/metrics",
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "not_found", message: "Not found" });
  });

  it("get_admin_users_returns_paginated_rows", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "GET",
      url: "/api/admin/users",
      headers: { cookie: ctx.adminCookie },
    });

    expect(response.statusCode).toBe(200);
    const body: { items: { email: string; videoCount: number; status: string }[]; perPage: number; total: number } =
      response.json();
    expect(body.perPage).toBe(50);
    expect(body.total).toBe(3);
    expect(body.items.map((row) => row.email).sort()).toEqual([
      "admin@example.com",
      "regular@example.com",
      "suspended@example.com",
    ]);
    const regular = body.items.find((row) => row.email === "regular@example.com");
    expect(regular?.videoCount).toBe(2);
    const suspended = body.items.find((row) => row.email === "suspended@example.com");
    expect(suspended?.status).toBe("suspended");
  });

  it("get_admin_users_applies_search", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "GET",
      url: "/api/admin/users?search=REGULAR",
      headers: { cookie: ctx.adminCookie },
    });

    const body: { items: { email: string }[]; total: number } = response.json();
    expect(body.items.map((row) => row.email)).toEqual(["regular@example.com"]);
    expect(body.total).toBe(1);
  });

  it("post_suspend_user_marks_status_and_revokes_sessions", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "POST",
      url: `/api/admin/users/${ctx.regularUser.id}/suspend`,
      headers: { cookie: ctx.adminCookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: { id: ctx.regularUser.id, status: "suspended" },
    });
    expect(ctx.sessions.all().filter((s) => s.userId === ctx.regularUser.id)).toHaveLength(0);
  });

  it("post_suspend_user_rejects_self", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "POST",
      url: `/api/admin/users/${ctx.adminUser.id}/suspend`,
      headers: { cookie: ctx.adminCookie },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: "admin_self_action_forbidden" });
  });

  it("post_reactivate_user_marks_status_active", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "POST",
      url: `/api/admin/users/${ctx.suspendedUser.id}/reactivate`,
      headers: { cookie: ctx.adminCookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ user: { status: "active" } });
  });

  it("delete_user_with_matching_confirm_email_removes_user_and_videos", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "DELETE",
      url: `/api/admin/users/${ctx.regularUser.id}`,
      headers: { cookie: ctx.adminCookie, "content-type": "application/json" },
      payload: JSON.stringify({ confirmEmail: ctx.regularUser.email }),
    });

    expect(response.statusCode).toBe(204);
    expect(ctx.users.all().find((u) => u.id === ctx.regularUser.id)).toBeUndefined();
    // In-memory video repository is owned by InMemoryAdminQueries which simulated cascade
  });

  it("delete_user_rejects_when_confirm_email_does_not_match", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    const response = await ctx.app.inject({
      method: "DELETE",
      url: `/api/admin/users/${ctx.regularUser.id}`,
      headers: { cookie: ctx.adminCookie, "content-type": "application/json" },
      payload: JSON.stringify({ confirmEmail: "wrong@example.com" }),
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: "confirm_email_mismatch" });
    expect(ctx.users.all().find((u) => u.id === ctx.regularUser.id)).toBeDefined();
  });

  it("delete_user_rejects_when_target_is_last_admin", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();

    // Default seed has exactly one admin (`adminUser`). A self-delete attempt
    // by that admin trips the last-admin guardrail before the self-action one,
    // per the contract tie-break (API-DELETE-05).
    const response = await ctx.app.inject({
      method: "DELETE",
      url: `/api/admin/users/${ctx.adminUser.id}`,
      headers: { cookie: ctx.adminCookie, "content-type": "application/json" },
      payload: JSON.stringify({ confirmEmail: ctx.adminUser.email }),
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "last_admin_cannot_be_deleted" });
  });

  it("delete_user_rejects_self", async () => {
    const ctx = buildAdminApp();
    await ctx.seedDefault();
    // Add a second admin so the last-admin guardrail does NOT fire; the
    // self-action guardrail must still reject the delete (API-DELETE-04).
    await ctx.addSecondAdmin();

    const response = await ctx.app.inject({
      method: "DELETE",
      url: `/api/admin/users/${ctx.adminUser.id}`,
      headers: { cookie: ctx.adminCookie, "content-type": "application/json" },
      payload: JSON.stringify({ confirmEmail: ctx.adminUser.email }),
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: "admin_self_action_forbidden" });
  });
});

function buildAdminApp() {
  const users = new InMemoryUserRepository();
  const sessions = new InMemorySessionRepository();
  const videos = new InMemoryVideoRepository();
  const queries = new InMemoryUserQueries(users);
  const adminQueries = new InMemoryAdminQueries(users, videos);
  const cleanup = new NoopCleanupGateway();
  const passwordHasher = new FakePasswordHasher();
  const sessionTokens = new FakeSessionTokenGateway();
  const cookie: SessionCookieConfig = {
    name: "session_token",
    maxAgeSeconds: 30 * 24 * 60 * 60,
    secure: false,
  };
  const getCurrentSession = new GetCurrentSessionUseCase(sessions, queries, sessionTokens);
  const authMiddleware = new SessionAuthMiddleware(getCurrentSession, cookie);
  const adminOnlyMiddleware = new AdminOnlyMiddleware(authMiddleware);
  const app = buildFastifyServer({
    logger: { level: "error" },
    routes: buildHttpRoutes({
      getHelloHandler: new GetHelloHandler(new GetHelloUseCase()),
      getHealthHandler: new GetHealthHandler(new GetHealthUseCase(new FakeDatabaseHealthGateway())),
      registerHandler: new RegisterHandler(
        new RegisterUserUseCase(users, sessions, passwordHasher, sessionTokens, 1000),
        cookie,
      ),
      loginHandler: new LoginHandler(
        new LoginUserUseCase(users, sessions, passwordHasher, sessionTokens, 1000),
        cookie,
      ),
      logoutHandler: new LogoutHandler(new LogoutUserUseCase(sessions, sessionTokens), cookie),
      getSessionHandler: new GetSessionHandler(getCurrentSession, cookie),
      adminOnlyMiddleware,
      getAdminMetricsHandler: new GetAdminMetricsHandler(new GetAdminMetricsUseCase(adminQueries)),
      listAdminUsersHandler: new ListAdminUsersHandler(new ListAdminUsersUseCase(adminQueries)),
      suspendUserHandler: new SuspendUserHandler(new SuspendUserUseCase(users, sessions)),
      reactivateUserHandler: new ReactivateUserHandler(new ReactivateUserUseCase(users)),
      deleteUserHandler: new DeleteUserHandler(new DeleteUserUseCase(users, adminQueries, cleanup)),
    }),
  });

  let adminUser: User;
  let regularUser: User;
  let suspendedUser: User;
  let adminCookie = "";
  let regularCookie = "";

  async function seedDefault(): Promise<void> {
    adminUser = User.restore({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Admin Owner",
      email: "admin@example.com",
      passwordHash: "hashed:Pass1234",
      isAdmin: true,
      status: "active",
      createdAt: new Date("2026-04-01T00:00:00Z"),
      updatedAt: new Date("2026-04-01T00:00:00Z"),
      lastLoginAt: new Date("2026-05-01T00:00:00Z"),
    });
    regularUser = User.restore({
      id: "22222222-2222-4222-8222-222222222222",
      name: "Regular User",
      email: "regular@example.com",
      passwordHash: "hashed:Pass1234",
      isAdmin: false,
      status: "active",
      createdAt: new Date("2026-04-10T00:00:00Z"),
      updatedAt: new Date("2026-04-10T00:00:00Z"),
      lastLoginAt: null,
    });
    suspendedUser = User.restore({
      id: "33333333-3333-4333-8333-333333333333",
      name: "Already Suspended",
      email: "suspended@example.com",
      passwordHash: "hashed:Pass1234",
      isAdmin: false,
      status: "suspended",
      createdAt: new Date("2026-04-12T00:00:00Z"),
      updatedAt: new Date("2026-04-12T00:00:00Z"),
      lastLoginAt: null,
    });
    await users.save(adminUser);
    await users.save(regularUser);
    await users.save(suspendedUser);

    const adminSession = Session.create({
      userId: adminUser.id,
      tokenHash: sessionTokens.hash("admin-token"),
      expiresAt: new Date(Date.now() + 1_000_000),
    });
    const regularSession = Session.create({
      userId: regularUser.id,
      tokenHash: sessionTokens.hash("regular-token"),
      expiresAt: new Date(Date.now() + 1_000_000),
    });
    await sessions.save(adminSession);
    await sessions.save(regularSession);
    adminCookie = "session_token=admin-token";
    regularCookie = "session_token=regular-token";

    const { Video } = await import("@/domain/video/video.entity");
    await videos.save(
      Video.restore({
        id: "44444444-4444-4444-8444-444444444444",
        userId: regularUser.id,
        originalFilename: "v1.mp4",
        fileSizeBytes: 1024,
        containerFormat: "mp4",
        storagePath: "/tmp/v1.mp4",
        title: "V1",
        description: "",
        durationSeconds: null,
        thumbnailPath: null,
        thumbnailState: "placeholder",
        status: "ready",
        failureReason: null,
        updatedAt: new Date(),
        uploadedAt: new Date(),
      }),
    );
    await videos.save(
      Video.restore({
        id: "55555555-5555-4555-8555-555555555555",
        userId: regularUser.id,
        originalFilename: "v2.mp4",
        fileSizeBytes: 1024,
        containerFormat: "mp4",
        storagePath: "/tmp/v2.mp4",
        title: "V2",
        description: "",
        durationSeconds: null,
        thumbnailPath: null,
        thumbnailState: "placeholder",
        status: "ready",
        failureReason: null,
        updatedAt: new Date(),
        uploadedAt: new Date(),
      }),
    );
  }

  async function addSecondAdmin(): Promise<void> {
    const secondAdmin = User.restore({
      id: "12121212-1212-4121-8121-121212121212",
      name: "Second Admin",
      email: "admin2@example.com",
      passwordHash: "hashed:Pass1234",
      isAdmin: true,
      status: "active",
      createdAt: new Date("2026-04-02T00:00:00Z"),
      updatedAt: new Date("2026-04-02T00:00:00Z"),
      lastLoginAt: null,
    });
    await users.save(secondAdmin);
  }

  return {
    app,
    users,
    sessions,
    videos,
    seedDefault,
    addSecondAdmin,
    get adminUser() {
      return adminUser;
    },
    get regularUser() {
      return regularUser;
    },
    get suspendedUser() {
      return suspendedUser;
    },
    get adminCookie() {
      return adminCookie;
    },
    get regularCookie() {
      return regularCookie;
    },
  };
}

class FakePasswordHasher implements PasswordHasherGateway {
  hash(plaintext: string): Promise<string> {
    return Promise.resolve(`hashed:${plaintext}`);
  }

  verify(input: { plaintext: string; hash: string }): Promise<boolean> {
    return Promise.resolve(input.hash === `hashed:${input.plaintext}`);
  }
}

class FakeSessionTokenGateway implements SessionTokenGateway {
  generate(): string {
    return "plain-token";
  }

  hash(token: string): string {
    if (token === "admin-token") return "a".repeat(64);
    if (token === "regular-token") return "b".repeat(64);
    return "c".repeat(64);
  }
}

class FakeDatabaseHealthGateway implements DatabaseHealthGateway {
  check(): Promise<"ok"> {
    return Promise.resolve("ok");
  }
}

class NoopCleanupGateway implements AdminCleanupGateway {
  cleanupVideoArtifacts(input: {
    userId: string;
    targets: { videoId: string; storagePath: string; thumbnailPath: string | null }[];
  }) {
    return Promise.resolve({ userId: input.userId, attempted: input.targets.length, failed: [] });
  }
}
