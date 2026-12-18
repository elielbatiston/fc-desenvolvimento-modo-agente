import { describe, expect, it } from "vitest";
import { FolderName } from "./folder-name.vo";

describe("FolderName", () => {
  it("accepts_one_character_name", () => {
    expect(FolderName.create("A").value).toBe("A");
  });

  it("accepts_eighty_character_name", () => {
    const eightyChars = "x".repeat(80);
    expect(FolderName.create(eightyChars).value).toBe(eightyChars);
  });

  it("rejects_empty_name_with_offending_value", () => {
    expect(() => FolderName.create("")).toThrow('Invalid folder name ""');
  });

  it("rejects_whitespace_only_name", () => {
    expect(() => FolderName.create("   ")).toThrow("1 to 80");
  });

  it("rejects_name_above_eighty_characters", () => {
    const eightyOne = "x".repeat(81);
    expect(() => FolderName.create(eightyOne)).toThrow("1 to 80");
  });

  it("trims_surrounding_whitespace_when_storing_value", () => {
    expect(FolderName.create("  Courses  ").value).toBe("Courses");
  });

  it("exposes_lowercase_for_duplicate_detection", () => {
    expect(FolderName.create("Courses").lowercase).toBe("courses");
  });
});
