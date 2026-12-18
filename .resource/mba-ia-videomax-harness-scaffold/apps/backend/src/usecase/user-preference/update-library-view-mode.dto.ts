import type { GetMyPreferencesOutput } from "./get-my-preferences.dto";

export type UpdateLibraryViewModeInput = {
  actorId: string;
  libraryViewMode: string;
};

export type UpdateLibraryViewModeOutput = GetMyPreferencesOutput;
