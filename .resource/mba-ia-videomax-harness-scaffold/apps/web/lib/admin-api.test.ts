import { describe, expect, it } from "vitest";
import { buildAdminUsersQueryString } from "./admin-api";

describe("buildAdminUsersQueryString", () => {
  it("attaches_search_sort_page_perPage_when_provided", () => {
    const string = buildAdminUsersQueryString({
      search: "alice",
      sortBy: "email",
      sortDir: "asc",
      page: 2,
      perPage: 25,
    });
    expect(string).toBe("?search=alice&sortBy=email&sortDir=asc&page=2&perPage=25");
  });

  it("returns_empty_string_when_no_filters_supplied", () => {
    expect(buildAdminUsersQueryString({})).toBe("");
  });
});
