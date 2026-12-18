import { describe, expect, it } from "vitest";
import { UnsupportedVideoFormatError } from "./errors";
import { VideoFormat } from "./video-format.vo";

describe("VideoFormat", () => {
  it("accepts_supported_formats_case_insensitively", () => {
    expect(VideoFormat.create("MP4").value).toBe("mp4");
    expect(VideoFormat.create(".Mov").value).toBe("mov");
  });

  it("rejects_unsupported_format_with_offending_value", () => {
    expect(() => VideoFormat.create("wmv")).toThrow(UnsupportedVideoFormatError);
    expect(() => VideoFormat.create("wmv")).toThrow("wmv");
  });
});
