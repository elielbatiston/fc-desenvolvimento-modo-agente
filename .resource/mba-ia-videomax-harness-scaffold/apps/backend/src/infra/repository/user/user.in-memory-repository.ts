import type { Email } from "@/domain/user/email.vo";
import type { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  constructor(initialUsers: User[] = []) {
    for (const user of initialUsers) this.users.set(user.id, user);
  }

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
