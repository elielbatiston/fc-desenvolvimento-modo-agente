import type { UserPreference } from "./user-preference.entity";

export interface UserPreferenceRepository {
  findByUser(userId: string): Promise<UserPreference | null>;
  save(preference: UserPreference): Promise<void>;
}
