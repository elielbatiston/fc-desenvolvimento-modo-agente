import { z } from "zod";
import { InvalidFullNameError } from "./errors";

const fullNameSchema = z.string().trim().min(1).max(120);

export class FullName {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): FullName {
    const parsed = fullNameSchema.safeParse(value);
    if (!parsed.success) throw new InvalidFullNameError(value);
    return new FullName(parsed.data);
  }

  static fromTrusted(value: string): FullName {
    return new FullName(value);
  }

  get value(): string {
    return this.rawValue;
  }
}
