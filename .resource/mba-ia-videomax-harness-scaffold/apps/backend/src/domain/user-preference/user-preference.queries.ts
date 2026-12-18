import type { LibraryViewModeValue } from "./library-view-mode.vo";

export type UserPreferenceReadModel = {
  libraryViewMode: LibraryViewModeValue;
};

export interface UserPreferenceQueries {
  getByUser(userId: string): Promise<UserPreferenceReadModel>;
}
