import type { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { UserPreferenceRepository } from "@/domain/user-preference/user-preference.repository";

export class InMemoryUserPreferenceRepository implements UserPreferenceRepository {
  private readonly preferences = new Map<string, UserPreference>();

  constructor(initialPreferences: UserPreference[] = []) {
    for (const preference of initialPreferences) this.preferences.set(preference.userId, preference);
  }

  findByUser(userId: string): Promise<UserPreference | null> {
    return Promise.resolve(this.preferences.get(userId) ?? null);
  }

  save(preference: UserPreference): Promise<void> {
    this.preferences.set(preference.userId, preference);
    return Promise.resolve();
  }

  all(): UserPreference[] {
    return [...this.preferences.values()];
  }
}
