import { describe, expect, it } from "vitest";
import { Transcription } from "./transcription.entity";
import { EmptyTranscriptionError } from "./errors";

describe("Transcription", () => {
  it("creates_transcription_with_ordered_segments", () => {
    const tx = Transcription.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      detectedLanguage: "en",
      segments: [
        { startSeconds: 0, endSeconds: 2, text: "first" },
        { startSeconds: 2, endSeconds: 5, text: "second" },
      ],
    });
    expect(tx.detectedLanguage).toBe("en");
    expect(tx.segments).toHaveLength(2);
    expect(tx.segments[0]?.text).toBe("first");
    expect(tx.segments[1]?.text).toBe("second");
  });

  it("rejects_empty_segments_list", () => {
    expect(() =>
      Transcription.create({
        videoId: "11111111-1111-4111-8111-111111111111",
        detectedLanguage: "en",
        segments: [],
      }),
    ).toThrowError(EmptyTranscriptionError);
  });

  it("supports_null_language", () => {
    const tx = Transcription.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      detectedLanguage: null,
      segments: [{ startSeconds: 0, endSeconds: 1, text: "hi" }],
    });
    expect(tx.detectedLanguage).toBeNull();
  });
});
