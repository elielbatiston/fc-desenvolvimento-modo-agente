import { describe, expect, it } from "vitest";
import { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { UserPreferenceRepository } from "@/domain/user-preference/user-preference.repository";
import { UpdateLibraryViewModeUseCase } from "./update-library-view-mode.usecase";

describe("UpdateLibraryViewModeUseCase", () => {
  it("creates_record_when_absent", async () => {
    const repository = new FakeUserPreferenceRepository();
    const useCase = new UpdateLibraryViewModeUseCase(repository);

    const output = await useCase.execute({ actorId: "user-1", libraryViewMode: "list" });

    expect(output.preferences.libraryViewMode).toBe("list");
    expect(repository.all()[0]?.libraryViewMode).toBe("list");
  });

  it("updates_existing_record", async () => {
    const repository = new FakeUserPreferenceRepository([
      UserPreference.create({ userId: "user-1", libraryViewMode: "grid" }),
    ]);
    const useCase = new UpdateLibraryViewModeUseCase(repository);

    await useCase.execute({ actorId: "user-1", libraryViewMode: "list" });

    expect(repository.all()).toHaveLength(1);
    expect(repository.all()[0]?.libraryViewMode).toBe("list");
  });

  it("rejects_unknown_view_mode", async () => {
    const useCase = new UpdateLibraryViewModeUseCase(new FakeUserPreferenceRepository());

    await expect(
      useCase.execute({ actorId: "user-1", libraryViewMode: "carousel" }),
    ).rejects.toMatchObject({ code: "invalid_library_view_mode" });
  });
});

class FakeUserPreferenceRepository implements UserPreferenceRepository {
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
