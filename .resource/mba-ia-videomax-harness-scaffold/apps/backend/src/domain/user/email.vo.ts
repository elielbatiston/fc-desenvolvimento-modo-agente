import { z } from "zod";
import { InvalidEmailError } from "./errors";

const emailSchema = z.string().trim().toLowerCase().email().max(320);

export class Email {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): Email {
    const parsed = emailSchema.safeParse(value);
    if (!parsed.success) throw new InvalidEmailError(value);
    return new Email(parsed.data);
  }

  static fromTrusted(value: string): Email {
    return new Email(value);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  get value(): string {
    return this.rawValue;
  }
}
