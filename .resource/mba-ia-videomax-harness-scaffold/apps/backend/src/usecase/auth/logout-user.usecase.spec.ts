import { describe, expect, it } from "vitest";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import { LogoutUserUseCase } from "./logout-user.usecase";

describe("LogoutUserUseCase", () => {
  it("revokes_active_session_on_logout", async () => {
    const session = Session.create({
      userId: "user-1",
      tokenHash: "a".repeat(64),
      expiresAt: new Date(Date.now() + 1000),
    });
    const sessions = new FakeSessionRepository([session]);
    const useCase = new LogoutUserUseCase(sessions, new FakeSessionTokenGateway());

    await expect(useCase.execute({ sessionToken: "plain-token" })).resolves.toEqual({
      loggedOut: true,
    });

    expect(sessions.all()[0]?.revokedAt).toBeInstanceOf(Date);
  });

  it("treats_missing_session_as_logged_out", async () => {
    const useCase = new LogoutUserUseCase(
      new FakeSessionRepository(),
      new FakeSessionTokenGateway(),
    );

    await expect(useCase.execute({ sessionToken: null })).resolves.toEqual({
      loggedOut: true,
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

  all(): Session[] {
    return [...this.sessions.values()];
  }
}
