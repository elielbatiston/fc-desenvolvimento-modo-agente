import { describe, expect, it } from "vitest";
import { UserPreference } from "./user-preference.entity";

describe("UserPreference", () => {
  it("creates_preference_with_grid_default", () => {
    const preference = UserPreference.create({ userId: "user-1" });

    expect(preference.userId).toBe("user-1");
    expect(preference.libraryViewMode).toBe("grid");
  });

  it("updates_view_mode_and_timestamp", () => {
    const preference = UserPreference.create({ userId: "user-1" });
    const changedAt = new Date("2026-05-02T12:00:00.000Z");

    preference.updateLibraryViewMode("list", changedAt);

    expect(preference.libraryViewMode).toBe("list");
    expect(preference.updatedAt).toBe(changedAt);
  });
});
