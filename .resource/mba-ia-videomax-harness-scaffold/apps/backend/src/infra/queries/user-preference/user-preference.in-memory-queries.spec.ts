import { describe, expect, it } from "vitest";
import { InMemoryUserPreferenceRepository } from "@/infra/repository/user-preference/user-preference.in-memory-repository";
import { InMemoryUserPreferenceQueries } from "./user-preference.in-memory-queries";

describe("InMemoryUserPreferenceQueries", () => {
  it("returns_grid_when_no_record_exists", async () => {
    const queries = new InMemoryUserPreferenceQueries(new InMemoryUserPreferenceRepository());

    const result = await queries.getByUser("user-1");

    expect(result.libraryViewMode).toBe("grid");
  });
});
