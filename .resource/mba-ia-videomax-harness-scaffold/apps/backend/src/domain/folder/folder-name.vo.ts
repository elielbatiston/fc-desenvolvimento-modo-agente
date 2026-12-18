import { InvalidFolderNameError } from "./errors";

const MIN_LENGTH = 1;
const MAX_LENGTH = 80;

export class FolderName {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): FolderName {
    if (typeof value !== "string") throw new InvalidFolderNameError(String(value));
    const trimmed = value.trim();
    if (trimmed.length < MIN_LENGTH || trimmed.length > MAX_LENGTH) {
      throw new InvalidFolderNameError(value);
    }
    return new FolderName(trimmed);
  }

  get value(): string {
    return this.rawValue;
  }

  get lowercase(): string {
    return this.rawValue.toLowerCase();
  }
}
