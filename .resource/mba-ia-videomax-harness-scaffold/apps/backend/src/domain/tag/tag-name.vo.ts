import { InvalidTagNameError } from "./errors";

export const TAG_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

export class TagName {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): TagName {
    if (typeof value !== "string") throw new InvalidTagNameError(String(value));
    const trimmed = value.trim();
    if (!TAG_NAME_PATTERN.test(trimmed)) throw new InvalidTagNameError(value);
    return new TagName(trimmed);
  }

  static isValid(value: string): boolean {
    if (typeof value !== "string") return false;
    return TAG_NAME_PATTERN.test(value.trim());
  }

  get value(): string {
    return this.rawValue;
  }

  equals(other: TagName): boolean {
    return this.rawValue === other.rawValue;
  }
}
