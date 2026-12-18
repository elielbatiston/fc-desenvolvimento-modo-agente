import { describe, expect, it } from "vitest";
import { LibraryViewMode } from "./library-view-mode.vo";

describe("LibraryViewMode", () => {
  it("accepts_grid_and_list", () => {
    expect(LibraryViewMode.create("grid").value).toBe("grid");
    expect(LibraryViewMode.create("list").value).toBe("list");
  });

  it("rejects_unknown_value_with_offending_value", () => {
    expect(() => LibraryViewMode.create("carousel")).toThrow(/carousel/);
  });
});
