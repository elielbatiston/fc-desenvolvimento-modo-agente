import type { LibraryViewModeValue } from "@/domain/user-preference/library-view-mode.vo";

export type GetMyPreferencesInput = {
  actorId: string;
};

export type GetMyPreferencesOutput = {
  preferences: {
    libraryViewMode: LibraryViewModeValue;
  };
};
