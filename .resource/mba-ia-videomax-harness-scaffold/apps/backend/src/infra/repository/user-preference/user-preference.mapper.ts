import { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { LibraryViewModeValue } from "@/domain/user-preference/library-view-mode.vo";

export type UserPreferencePersistenceRecord = {
  userId: string;
  libraryViewMode: string;
  createdAt: Date;
  updatedAt: Date;
};

export type UserPreferencePersistenceWrite = {
  userId: string;
  libraryViewMode: LibraryViewModeValue;
  createdAt: Date;
  updatedAt: Date;
};

export function toUserPreferenceEntity(row: UserPreferencePersistenceRecord): UserPreference {
  return UserPreference.restore({
    userId: row.userId,
    libraryViewMode: row.libraryViewMode,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toUserPreferencePersistence(preference: UserPreference): UserPreferencePersistenceWrite {
  return {
    userId: preference.userId,
    libraryViewMode: preference.libraryViewMode,
    createdAt: preference.createdAt,
    updatedAt: preference.updatedAt,
  };
}
