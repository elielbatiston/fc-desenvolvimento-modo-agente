import { describe, expect, it } from "vitest";
import { UserPreference } from "@/domain/user-preference/user-preference.entity";
import { InMemoryUserPreferenceRepository } from "./user-preference.in-memory-repository";

describe("InMemoryUserPreferenceRepository", () => {
  it("upserts_preference_for_user", async () => {
    const repository = new InMemoryUserPreferenceRepository();
    const preference = UserPreference.create({ userId: "user-1" });
    preference.updateLibraryViewMode("list");

    await repository.save(preference);

    expect((await repository.findByUser("user-1"))?.libraryViewMode).toBe("list");
  });
});
