import { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { UserPreferenceRepository } from "@/domain/user-preference/user-preference.repository";
import type {
  UpdateLibraryViewModeInput,
  UpdateLibraryViewModeOutput,
} from "./update-library-view-mode.dto";

export class UpdateLibraryViewModeUseCase {
  constructor(private readonly preferences: UserPreferenceRepository) {}

  async execute(input: UpdateLibraryViewModeInput): Promise<UpdateLibraryViewModeOutput> {
    const existing = await this.preferences.findByUser(input.actorId);
    const preference = existing ?? UserPreference.create({ userId: input.actorId });
    preference.updateLibraryViewMode(input.libraryViewMode);
    await this.preferences.save(preference);
    return { preferences: { libraryViewMode: preference.libraryViewMode } };
  }
}
