import { describe, expect, it } from "vitest";
import type { Email } from "@/domain/user/email.vo";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import type { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";
import type { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { RegisterUserUseCase } from "./register-user.usecase";

describe("RegisterUserUseCase", () => {
  it("registers_user_and_creates_session", async () => {
    const users = new FakeUserRepository();
    const sessions = new FakeSessionRepository();
    const useCase = new RegisterUserUseCase(
      users,
      sessions,
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      30 * 24 * 60 * 60 * 1000,
    );

    const output = await useCase.execute({
      name: "New User",
      email: "New@Example.com",
      password: "Pass1234",
    });

    expect(output.user.email).toBe("new@example.com");
    expect(output.user.isAdmin).toBe(false);
    expect(output.sessionToken).toBe("plain-token");
    expect(users.all()[0]?.passwordHash).toBe("hashed:Pass1234");
    expect(sessions.all()).toHaveLength(1);
  });

  it("rejects_duplicate_registration", async () => {
    const users = new FakeUserRepository();
    const useCase = new RegisterUserUseCase(
      users,
      new FakeSessionRepository(),
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );
    await useCase.execute({
      name: "Existing User",
      email: "existing@example.com",
      password: "Pass1234",
    });

    await expect(
      useCase.execute({
        name: "Existing User",
        email: "EXISTING@example.com",
        password: "Pass1234",
      }),
    ).rejects.toMatchObject({
      code: "email_already_exists",
      message: "An account with this email already exists — try logging in",
    });
  });

  it("rejects_each_password_rule", async () => {
    const useCase = new RegisterUserUseCase(
      new FakeUserRepository(),
      new FakeSessionRepository(),
      new FakePasswordHasher(),
      new FakeSessionTokenGateway(),
      1000,
    );

    await expect(registerWithPassword(useCase, "abc1")).rejects.toThrow(
      "Password must be at least 8 characters",
    );
    await expect(registerWithPassword(useCase, "12345678")).rejects.toThrow(
      "Password must contain at least one letter",
    );
    await expect(registerWithPassword(useCase, "abcdefgh")).rejects.toThrow(
      "Password must contain at least one number",
    );
  });
});

function registerWithPassword(useCase: RegisterUserUseCase, password: string): Promise<unknown> {
  return useCase.execute({
    name: "New User",
    email: `${password}@example.com`,
    password,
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

class FakeUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  findById(id: UserId): Promise<User | null> {
    return Promise.resolve(this.users.get(id.value) ?? null);
  }

  findByEmail(email: Email): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email === email.value) return Promise.resolve(user);
    }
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

  all(): User[] {
    return [...this.users.values()];
  }
}

class FakeSessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, Session>();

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
