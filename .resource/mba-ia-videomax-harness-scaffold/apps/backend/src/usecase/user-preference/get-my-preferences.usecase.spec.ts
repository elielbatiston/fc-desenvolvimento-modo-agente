import { describe, expect, it } from "vitest";
import { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { UserPreferenceQueries, UserPreferenceReadModel } from "@/domain/user-preference/user-preference.queries";
import { GetMyPreferencesUseCase } from "./get-my-preferences.usecase";

describe("GetMyPreferencesUseCase", () => {
  it("returns_grid_default_when_no_record_exists", async () => {
    const useCase = new GetMyPreferencesUseCase(new FakeUserPreferenceQueries());

    const output = await useCase.execute({ actorId: "user-1" });

    expect(output.preferences.libraryViewMode).toBe("grid");
  });

  it("returns_persisted_view_mode_when_record_exists", async () => {
    const useCase = new GetMyPreferencesUseCase(new FakeUserPreferenceQueries([
      UserPreference.create({ userId: "user-1", libraryViewMode: "list" }),
    ]));

    const output = await useCase.execute({ actorId: "user-1" });

    expect(output.preferences.libraryViewMode).toBe("list");
  });
});

class FakeUserPreferenceQueries implements UserPreferenceQueries {
  constructor(private readonly preferences: UserPreference[] = []) {}

  getByUser(userId: string): Promise<UserPreferenceReadModel> {
    const preference = this.preferences.find((candidate) => candidate.userId === userId);
    return Promise.resolve({ libraryViewMode: preference?.libraryViewMode ?? "grid" });
  }
}
