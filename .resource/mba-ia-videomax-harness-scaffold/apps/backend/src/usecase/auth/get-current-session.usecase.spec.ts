import { describe, expect, it } from "vitest";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import { User } from "@/domain/user/user.entity";
import type { CurrentUserReadModel, UserQueries } from "@/domain/user/user.queries";
import { GetCurrentSessionUseCase } from "./get-current-session.usecase";

describe("GetCurrentSessionUseCase", () => {
  it("returns_authenticated_user_for_active_session", async () => {
    const user = User.create({
      name: "Session User",
      email: "session@example.com",
      passwordHash: "hash",
    });
    const session = Session.create({
      userId: user.id,
      tokenHash: "a".repeat(64),
      expiresAt: new Date(Date.now() + 1000),
    });
    const useCase = new GetCurrentSessionUseCase(
      new FakeSessionRepository([session]),
      new FakeUserQueries([
        {
          id: user.id,
          name: user.name,
          email: user.email,
          isAdmin: user.isAdmin,
          status: "active",
        },
      ]),
      new FakeSessionTokenGateway(),
    );

    await expect(useCase.execute({ sessionToken: "plain-token" })).resolves.toEqual({
      authenticated: true,
      user: {
        id: user.id,
        name: "Session User",
        email: "session@example.com",
        isAdmin: false,
      },
    });
  });

  it("returns_anonymous_for_expired_or_revoked_session", async () => {
    const expired = Session.create({
      userId: "user-1",
      tokenHash: "a".repeat(64),
      expiresAt: new Date(Date.now() - 1000),
    });
    const useCase = new GetCurrentSessionUseCase(
      new FakeSessionRepository([expired]),
      new FakeUserQueries(),
      new FakeSessionTokenGateway(),
    );

    await expect(useCase.execute({ sessionToken: "plain-token" })).resolves.toEqual({
      authenticated: false,
    });
    await expect(useCase.execute({ sessionToken: null })).resolves.toEqual({
      authenticated: false,
    });
  });

  it("treats_suspended_user_as_anonymous", async () => {
    const user = User.create({
      name: "Suspended User",
      email: "suspended@example.com",
      passwordHash: "hash",
    });
    const session = Session.create({
      userId: user.id,
      tokenHash: "a".repeat(64),
      expiresAt: new Date(Date.now() + 1000),
    });
    const useCase = new GetCurrentSessionUseCase(
      new FakeSessionRepository([session]),
      new FakeUserQueries([
        {
          id: user.id,
          name: user.name,
          email: user.email,
          isAdmin: user.isAdmin,
          status: "suspended",
        },
      ]),
      new FakeSessionTokenGateway(),
    );

    await expect(useCase.execute({ sessionToken: "plain-token" })).resolves.toEqual({
      authenticated: false,
    });
  });
});

class FakeSessionTokenGateway implements SessionTokenGateway {
  generate(): string {
    return "plain-token";
  }

  hash(): string {
    return "a".repeat(64);
  }
}

class FakeSessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, Session>();

  constructor(initialSessions: Session[] = []) {
    for (const session of initialSessions) this.sessions.set(session.id, session);
  }

  findById(id: SessionId): Promise<Session | null> {
    return Promise.resolve(this.sessions.get(id.value) ?? null);
  }

  findByTokenHash(tokenHash: string): Promise<Session | null> {
    for (const session of this.sessions.values()) {
      if (session.tokenHash === tokenHash) return Promise.resolve(session);
    }
    return Promise.resolve(null);
  }

  save(session: Session): Promise<void> {
    this.sessions.set(session.id, session);
    return Promise.resolve();
  }

  delete(id: SessionId): Promise<void> {
    this.sessions.delete(id.value);
    return Promise.resolve();
  }

  deleteAllForUser(userId: string): Promise<void> {
    for (const [id, session] of this.sessions) {
      if (session.userId === userId) this.sessions.delete(id);
    }
    return Promise.resolve();
  }
}

class FakeUserQueries implements UserQueries {
  private readonly users = new Map<string, CurrentUserReadModel>();

  constructor(initialUsers: CurrentUserReadModel[] = []) {
    for (const user of initialUsers) this.users.set(user.id, user);
  }

  findCurrentUserById(id: string): Promise<CurrentUserReadModel | null> {
    return Promise.resolve(this.users.get(id) ?? null);
  }
}
