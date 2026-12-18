import { describe, expect, it } from "vitest";
import { VideoDescription } from "./video-description.vo";

describe("VideoDescription", () => {
  it("accepts_empty_description", () => {
    const description = VideoDescription.create("");

    expect(description.value).toBe("");
  });

  it("accepts_two_thousand_character_description", () => {
    const description = VideoDescription.create("a".repeat(2000));

    expect(description.value).toHaveLength(2000);
  });

  it("rejects_description_above_two_thousand_with_offending_length", () => {
    expect(() => VideoDescription.create("a".repeat(2001))).toThrow(/2001/);
  });
});
