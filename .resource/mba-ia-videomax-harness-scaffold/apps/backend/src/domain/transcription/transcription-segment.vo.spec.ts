import { describe, expect, it } from "vitest";
import { TranscriptionSegment } from "./transcription-segment.vo";
import { InvalidTranscriptionSegmentError } from "./errors";

describe("TranscriptionSegment", () => {
  it("accepts_valid_range_and_text", () => {
    const segment = TranscriptionSegment.create({ startSeconds: 0, endSeconds: 1.5, text: "hello" });
    expect(segment.startSeconds).toBe(0);
    expect(segment.endSeconds).toBe(1.5);
    expect(segment.text).toBe("hello");
  });

  it("rejects_negative_start", () => {
    expect(() =>
      TranscriptionSegment.create({ startSeconds: -1, endSeconds: 2, text: "x" }),
    ).toThrowError(InvalidTranscriptionSegmentError);
  });

  it("rejects_end_before_start", () => {
    expect(() =>
      TranscriptionSegment.create({ startSeconds: 5, endSeconds: 4, text: "x" }),
    ).toThrowError(InvalidTranscriptionSegmentError);
  });

  it("rejects_empty_text", () => {
    expect(() =>
      TranscriptionSegment.create({ startSeconds: 0, endSeconds: 1, text: "   " }),
    ).toThrowError(InvalidTranscriptionSegmentError);
  });
});
