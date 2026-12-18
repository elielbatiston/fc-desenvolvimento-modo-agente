import { describe, expect, it } from "vitest";
import type { Email } from "@/domain/user/email.vo";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { User, type User as UserEntity } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";
import type { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import { LoginUserUseCase } from "./login-user.usecase";

describe("LoginUserUseCase", () => {
  it("logs_in_with_valid_credentials", async () => {
    const user = User.create({
      name: "Existing User",
      email: "existing@example.com",
      passwordHash: "hashed:Pass1234",
    });
    const users = new FakeUserRepository([user]);
    const sessions = new FakeSessionRepository();
    const useCase = new LoginUserUseCase(
      users,
      sessions,
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );

    const output = await useCase.execute({
      email: "existing@example.com",
      password: "Pass1234",
    });

    expect(output.user.email).toBe("existing@example.com");
    expect(users.all()[0]?.lastLoginAt).toBeInstanceOf(Date);
    expect(sessions.all()).toHaveLength(1);
  });

  it("rejects_wrong_password_generically", async () => {
    const user = User.create({
      name: "Existing User",
      email: "existing@example.com",
      passwordHash: "hashed:Pass1234",
    });
    const useCase = new LoginUserUseCase(
      new FakeUserRepository([user]),
      new FakeSessionRepository(),
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );

    await expect(
      useCase.execute({ email: "existing@example.com", password: "wrong-password" }),
    ).rejects.toMatchObject({
      code: "invalid_credentials",
      message: "Invalid email or password",
    });
  });

  it("rejects_unknown_email_generically", async () => {
    const useCase = new LoginUserUseCase(
      new FakeUserRepository(),
      new FakeSessionRepository(),
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );

    await expect(
      useCase.execute({ email: "missing@example.com", password: "Pass1234" }),
    ).rejects.toMatchObject({
      code: "invalid_credentials",
      message: "Invalid email or password",
    });
  });

  it("rejects_login_for_suspended_user_with_account_suspended", async () => {
    const user = User.create({
      name: "Suspended User",
      email: "suspended@example.com",
      passwordHash: "hashed:Pass1234",
    });
    user.suspend();
    const useCase = new LoginUserUseCase(
      new FakeUserRepository([user]),
      new FakeSessionRepository(),
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );

    await expect(
      useCase.execute({ email: "suspended@example.com", password: "Pass1234" }),
    ).rejects.toMatchObject({
      code: "account_suspended",
      message: "This account has been suspended",
    });
  });
});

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

  hash(): string {
    return "a".repeat(64);
  }
}

class FakeUserRepository implements UserRepository {
  private readonly users = new Map<string, UserEntity>();

  constructor(initialUsers: UserEntity[] = []) {
    for (const user of initialUsers) this.users.set(user.id, user);
  }

  findById(id: UserId): Promise<UserEntity | null> {
    return Promise.resolve(this.users.get(id.value) ?? null);
  }

  findByEmail(email: Email): Promise<UserEntity | null> {
    for (const user of this.users.values()) {
      if (user.email === email.value) return Promise.resolve(user);
    }
    return Promise.resolve(null);
  }

  save(user: UserEntity): Promise<void> {
    this.users.set(user.id, user);
    return Promise.resolve();
  }

  delete(id: UserId): Promise<void> {
    this.users.delete(id.value);
    return Promise.resolve();
  }

  all(): UserEntity[] {
    return [...this.users.values()];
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
