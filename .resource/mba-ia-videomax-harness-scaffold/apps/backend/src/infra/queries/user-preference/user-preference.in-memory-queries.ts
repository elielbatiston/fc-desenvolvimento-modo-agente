import type {
  UserPreferenceQueries,
  UserPreferenceReadModel,
} from "@/domain/user-preference/user-preference.queries";
import type { InMemoryUserPreferenceRepository } from "@/infra/repository/user-preference/user-preference.in-memory-repository";

export class InMemoryUserPreferenceQueries implements UserPreferenceQueries {
  constructor(private readonly preferences: InMemoryUserPreferenceRepository) {}

  async getByUser(userId: string): Promise<UserPreferenceReadModel> {
    const preference = await this.preferences.findByUser(userId);
    return { libraryViewMode: preference?.libraryViewMode ?? "grid" };
  }
}
