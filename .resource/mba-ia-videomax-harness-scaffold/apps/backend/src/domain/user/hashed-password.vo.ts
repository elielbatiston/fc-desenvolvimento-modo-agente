import { InvalidPasswordHashError, WeakPasswordError } from "./errors";

export class HashedPassword {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): HashedPassword {
    return HashedPassword.restore(value);
  }

  static assertPlaintextRules(value: string): void {
    if (value.length < 8) throw new WeakPasswordError("minimum_length", value);
    if (!/[A-Za-z]/.test(value)) throw new WeakPasswordError("letter", value);
    if (!/[0-9]/.test(value)) throw new WeakPasswordError("number", value);
  }

  static restore(value: string): HashedPassword {
    if (value.trim().length === 0) throw new InvalidPasswordHashError(value);
    return new HashedPassword(value);
  }

  get value(): string {
    return this.rawValue;
  }
}
