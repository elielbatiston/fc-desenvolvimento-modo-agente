import { describe, expect, it } from "vitest";
import { VideoTitle } from "./video-title.vo";

describe("VideoTitle", () => {
  it("derives_title_from_filename_without_extension", () => {
    expect(VideoTitle.fromFilename("Lecture 05.mkv").value).toBe("Lecture 05");
  });

  it("rejects_empty_title_with_expected_shape", () => {
    expect(() => VideoTitle.create("")).toThrow("Expected 1 to 200 non-empty characters");
  });
});
