import { z } from "zod";
import { InvalidDetectedLanguageError } from "./errors";

const schema = z.string().regex(/^[a-z]{2}$/);

export class DetectedLanguage {
  private constructor(private readonly raw: string) {}

  static create(value: string): DetectedLanguage {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new InvalidDetectedLanguageError(value);
    return new DetectedLanguage(parsed.data);
  }

  static fromOptional(value: string | null | undefined): DetectedLanguage | null {
    if (value === null || value === undefined) return null;
    return DetectedLanguage.create(value);
  }

  get value(): string {
    return this.raw;
  }
}
