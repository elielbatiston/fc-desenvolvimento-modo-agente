import { describe, expect, it } from "vitest";
import { InvalidTagNameError } from "./errors";
import { TagName } from "./tag-name.vo";

describe("TagName", () => {
  it("accepts_lowercase_alphanumeric", () => {
    expect(TagName.create("lecture").value).toBe("lecture");
    expect(TagName.create("rnn123").value).toBe("rnn123");
  });

  it("accepts_internal_hyphen", () => {
    expect(TagName.create("deep-learning").value).toBe("deep-learning");
    expect(TagName.create("a-b").value).toBe("a-b");
  });

  it("rejects_uppercase_with_offending_value", () => {
    expect(() => TagName.create("Lecture")).toThrow(InvalidTagNameError);
    expect(() => TagName.create("Lecture")).toThrow("Lecture");
  });

  it("rejects_leading_hyphen_with_offending_value", () => {
    expect(() => TagName.create("-edge")).toThrow(InvalidTagNameError);
    expect(() => TagName.create("-edge")).toThrow("-edge");
  });

  it("rejects_trailing_hyphen_with_offending_value", () => {
    expect(() => TagName.create("edge-")).toThrow(InvalidTagNameError);
    expect(() => TagName.create("edge-")).toThrow("edge-");
  });

  it("rejects_space_with_offending_value", () => {
    expect(() => TagName.create("with space")).toThrow(InvalidTagNameError);
    expect(() => TagName.create("with space")).toThrow("with space");
  });

  it("rejects_empty_with_offending_value", () => {
    expect(() => TagName.create("")).toThrow(InvalidTagNameError);
  });

  it("rejects_above_forty_characters", () => {
    const longName = "a".repeat(41);
    expect(() => TagName.create(longName)).toThrow(InvalidTagNameError);
  });

  it("accepts_exactly_forty_characters", () => {
    const longName = "a".repeat(40);
    expect(TagName.create(longName).value).toBe(longName);
  });

  it("rejects_single_hyphen", () => {
    expect(() => TagName.create("-")).toThrow(InvalidTagNameError);
  });
});
