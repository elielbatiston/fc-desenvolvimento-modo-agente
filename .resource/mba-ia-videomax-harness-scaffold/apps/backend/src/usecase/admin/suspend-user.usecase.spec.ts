import { describe, expect, it } from "vitest";
import type { Email } from "@/domain/user/email.vo";
import { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";
import { SuspendUserUseCase } from "./suspend-user.usecase";

describe("SuspendUserUseCase", () => {
  it("suspends_active_user_and_revokes_sessions", async () => {
    const target = User.create({ name: "Target", email: "target@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const sessions = new FakeSessionRepository([
      Session.create({
        userId: target.id,
        tokenHash: "a".repeat(64),
        expiresAt: new Date(Date.now() + 1_000_000),
      }),
    ]);
    const useCase = new SuspendUserUseCase(users, sessions);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      targetUserId: target.id,
    });

    expect(output.user.status).toBe("suspended");
    expect(users.byId(target.id)?.status).toBe("suspended");
    expect(sessions.all()).toHaveLength(0);
  });

  it("rejects_self_suspend_with_admin_self_action_forbidden", async () => {
    const useCase = new SuspendUserUseCase(new FakeUserRepository(), new FakeSessionRepository());

    await expect(
      useCase.execute({ actorId: "x", actorIsAdmin: true, targetUserId: "x" }),
    ).rejects.toMatchObject({ code: "admin_self_action_forbidden" });
  });

  it("rejects_non_admin_actor", async () => {
    const useCase = new SuspendUserUseCase(new FakeUserRepository(), new FakeSessionRepository());

    await expect(
      useCase.execute({ actorId: "a", actorIsAdmin: false, targetUserId: "b" }),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("revokes_sessions_even_when_already_suspended", async () => {
    const target = User.create({ name: "Target", email: "t@example.com", passwordHash: "hash" });
    target.suspend();
    const users = new FakeUserRepository([target]);
    const sessions = new FakeSessionRepository([
      Session.create({
        userId: target.id,
        tokenHash: "b".repeat(64),
        expiresAt: new Date(Date.now() + 1_000_000),
      }),
    ]);
    const useCase = new SuspendUserUseCase(users, sessions);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      targetUserId: target.id,
    });

    expect(output.user.status).toBe("suspended");
    expect(sessions.all()).toHaveLength(0);
  });
});

class FakeUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  constructor(initial: User[] = []) {
    for (const user of initial) this.users.set(user.id, user);
  }

  findById(id: UserId): Promise<User | null> {
    return Promise.resolve(this.users.get(id.value) ?? null);
  }

  findByEmail(_email: Email): Promise<User | null> {
    return Promise.resolve(null);
  }

  save(user: User): Promise<void> {
    this.users.set(user.id, user);
    return Promise.resolve();
  }

  delete(id: UserId): Promise<void> {
    this.users.delete(id.value);
    return Promise.resolve();
  }

  byId(id: string): User | undefined {
    return this.users.get(id);
  }
}

class FakeSessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, Session>();

  constructor(initial: Session[] = []) {
    for (const session of initial) this.sessions.set(session.id, session);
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
