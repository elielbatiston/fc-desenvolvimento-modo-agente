import type { UserPreferenceQueries } from "@/domain/user-preference/user-preference.queries";
import type { GetMyPreferencesInput, GetMyPreferencesOutput } from "./get-my-preferences.dto";

export class GetMyPreferencesUseCase {
  constructor(private readonly preferences: UserPreferenceQueries) {}

  async execute(input: GetMyPreferencesInput): Promise<GetMyPreferencesOutput> {
    return { preferences: await this.preferences.getByUser(input.actorId) };
  }
}
