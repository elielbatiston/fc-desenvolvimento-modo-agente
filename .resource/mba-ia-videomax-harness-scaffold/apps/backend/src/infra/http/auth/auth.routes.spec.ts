import { describe, expect, it } from "vitest";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { InMemorySessionRepository } from "@/infra/repository/session/session.in-memory-repository";
import { InMemoryUserQueries } from "@/infra/queries/user/user.in-memory-queries";
import { InMemoryUserRepository } from "@/infra/repository/user/user.in-memory-repository";
import { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { LoginUserUseCase } from "@/usecase/auth/login-user.usecase";
import { LogoutUserUseCase } from "@/usecase/auth/logout-user.usecase";
import { RegisterUserUseCase } from "@/usecase/auth/register-user.usecase";
import { buildFastifyServer } from "@/infra/http/fastify-server";
import { buildHttpRoutes } from "@/infra/http/index";
import type { SessionCookieConfig } from "@/infra/http/cookies";
import { GetHelloHandler } from "@/infra/http/hello/get-hello.handler";
import { GetHelloUseCase } from "@/usecase/hello/get-hello.usecase";
import { GetHealthHandler } from "@/infra/http/health/get-health.handler";
import { GetHealthUseCase } from "@/usecase/health/get-health.usecase";
import type { DatabaseHealthGateway } from "@/domain/health/database-health.gateway";
import { RegisterHandler } from "./register.handler";
import { LoginHandler } from "./login.handler";
import { LogoutHandler } from "./logout.handler";
import { GetSessionHandler } from "./get-session.handler";

describe("auth HTTP handlers", () => {
  it("sets_secure_session_cookie_on_register", async () => {
    const app = buildAuthApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { name: "New User", email: "New@Example.com", password: "Pass1234" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      user: { name: "New User", email: "new@example.com", isAdmin: false },
    });
    expect(response.headers["set-cookie"]).toContain("session_token=plain-token");
    expect(response.headers["set-cookie"]).toContain("HttpOnly");
    expect(response.headers["set-cookie"]).toContain("SameSite=Lax");
    expect(response.headers["set-cookie"]).toContain("Path=/");
  });

  it("returns_duplicate_email_error", async () => {
    const app = buildAuthApp();
    await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { name: "Existing User", email: "existing@example.com", password: "Pass1234" },
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { name: "Existing User", email: "EXISTING@example.com", password: "Pass1234" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      code: "email_already_exists",
      message: "An account with this email already exists — try logging in",
    });
  });

  it("logs_in_and_returns_current_session", async () => {
    const app = buildAuthApp();
    await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { name: "Existing User", email: "existing@example.com", password: "Pass1234" },
    });

    const login = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "existing@example.com", password: "Pass1234" },
    });
    const session = await app.inject({
      method: "GET",
      url: "/api/auth/session",
      headers: { cookie: login.headers["set-cookie"] },
    });

    expect(login.statusCode).toBe(200);
    expect(session.json()).toMatchObject({
      authenticated: true,
      user: { email: "existing@example.com" },
    });
    expect(JSON.stringify(session.json())).not.toContain("plain-token");
  });

  it("returns_generic_invalid_credentials_error", async () => {
    const app = buildAuthApp();

    const response = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "missing@example.com", password: "wrong-password" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      code: "invalid_credentials",
      message: "Invalid email or password",
    });
  });

  it("clears_cookie_on_logout", async () => {
    const app = buildAuthApp();
    const register = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { name: "Session User", email: "session@example.com", password: "Pass1234" },
    });

    const logout = await app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { cookie: register.headers["set-cookie"] },
    });
    const session = await app.inject({
      method: "GET",
      url: "/api/auth/session",
      headers: { cookie: register.headers["set-cookie"] },
    });

    expect(logout.statusCode).toBe(204);
    expect(logout.headers["set-cookie"]).toContain("Max-Age=0");
    expect(session.json()).toEqual({ authenticated: false });
  });
});

function buildAuthApp() {
  const users = new InMemoryUserRepository();
  const sessions = new InMemorySessionRepository();
  const queries = new InMemoryUserQueries(users);
  const passwordHasher = new FakePasswordHasher();
  const sessionTokens = new FakeSessionTokenGateway();
  const cookie: SessionCookieConfig = {
    name: "session_token",
    maxAgeSeconds: 30 * 24 * 60 * 60,
    secure: false,
  };
  const getCurrentSession = new GetCurrentSessionUseCase(sessions, queries, sessionTokens);
  return buildFastifyServer({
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
    }),
  });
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
    return token === "plain-token" ? "a".repeat(64) : "b".repeat(64);
  }
}

class FakeDatabaseHealthGateway implements DatabaseHealthGateway {
  check(): Promise<"ok"> {
    return Promise.resolve("ok");
  }
}
