import { describe, expect, it } from "vitest";
import type { Email } from "@/domain/user/email.vo";
import { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";
import { ReactivateUserUseCase } from "./reactivate-user.usecase";

describe("ReactivateUserUseCase", () => {
  it("reactivates_suspended_user", async () => {
    const target = User.create({ name: "Target", email: "t@example.com", passwordHash: "hash" });
    target.suspend();
    const users = new FakeUserRepository([target]);
    const useCase = new ReactivateUserUseCase(users);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      targetUserId: target.id,
    });

    expect(output.user.status).toBe("active");
    expect(users.byId(target.id)?.status).toBe("active");
  });

  it("rejects_self_reactivate_with_admin_self_action_forbidden", async () => {
    const useCase = new ReactivateUserUseCase(new FakeUserRepository());

    await expect(
      useCase.execute({ actorId: "x", actorIsAdmin: true, targetUserId: "x" }),
    ).rejects.toMatchObject({ code: "admin_self_action_forbidden" });
  });

  it("rejects_non_admin_actor", async () => {
    const useCase = new ReactivateUserUseCase(new FakeUserRepository());

    await expect(
      useCase.execute({ actorId: "a", actorIsAdmin: false, targetUserId: "b" }),
    ).rejects.toMatchObject({ code: "not_found" });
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
