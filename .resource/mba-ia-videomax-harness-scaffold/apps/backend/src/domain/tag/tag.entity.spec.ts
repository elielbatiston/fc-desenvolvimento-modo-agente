import { describe, expect, it } from "vitest";
import { InvalidTagNameError } from "./errors";
import { Tag } from "./tag.entity";

describe("Tag", () => {
  it("creates_tag_with_normalized_name", () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });

    expect(tag.userId).toBe("user-1");
    expect(tag.name).toBe("lecture");
    expect(tag.id.length).toBeGreaterThan(0);
  });

  it("renames_tag_to_new_valid_name", () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    tag.rename("lectures");

    expect(tag.name).toBe("lectures");
  });

  it("rejects_rename_to_invalid_name", () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    expect(() => tag.rename("BadName")).toThrow(InvalidTagNameError);
  });
});
