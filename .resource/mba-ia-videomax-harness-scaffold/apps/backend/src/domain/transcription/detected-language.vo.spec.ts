import { describe, expect, it } from "vitest";
import { DetectedLanguage } from "./detected-language.vo";
import { InvalidDetectedLanguageError } from "./errors";

describe("DetectedLanguage", () => {
  it("accepts_iso_639_1_codes", () => {
    expect(DetectedLanguage.create("en").value).toBe("en");
    expect(DetectedLanguage.create("pt").value).toBe("pt");
  });

  it("accepts_null", () => {
    expect(DetectedLanguage.fromOptional(null)).toBeNull();
    expect(DetectedLanguage.fromOptional(undefined)).toBeNull();
  });

  it("rejects_invalid_codes_with_offending_value", () => {
    expect(() => DetectedLanguage.create("english")).toThrowError(InvalidDetectedLanguageError);
    expect(() => DetectedLanguage.create("EN")).toThrowError(InvalidDetectedLanguageError);
    try {
      DetectedLanguage.create("english");
    } catch (error) {
      expect((error as Error).message).toContain("english");
    }
  });
});
