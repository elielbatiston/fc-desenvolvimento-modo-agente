import type { CurrentUserReadModel, UserQueries } from "@/domain/user/user.queries";
import type { InMemoryUserRepository } from "@/infra/repository/user/user.in-memory-repository";

export class InMemoryUserQueries implements UserQueries {
  constructor(private readonly users: InMemoryUserRepository) {}

  findCurrentUserById(id: string): Promise<CurrentUserReadModel | null> {
    const user = this.users.all().find((candidate) => candidate.id === id);
    if (!user) return Promise.resolve(null);
    return Promise.resolve({
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      status: user.status,
    });
  }
}
