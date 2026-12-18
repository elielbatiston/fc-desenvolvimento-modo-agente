import { describe, expect, it } from "vitest";
import { validateRegisterPayload } from "./auth-api";

describe("validateRegisterPayload", () => {
  it("returns_rule_specific_password_errors", () => {
    expect(
      validateRegisterPayload({
        name: "User",
        email: "user@example.com",
        password: "abc1",
        passwordConfirmation: "abc1",
      }).password,
    ).toBe("Password must be at least 8 characters.");
    expect(
      validateRegisterPayload({
        name: "User",
        email: "user@example.com",
        password: "12345678",
        passwordConfirmation: "12345678",
      }).password,
    ).toBe("Password must contain at least one letter.");
    expect(
      validateRegisterPayload({
        name: "User",
        email: "user@example.com",
        password: "abcdefgh",
        passwordConfirmation: "abcdefgh",
      }).password,
    ).toBe("Password must contain at least one number.");
  });
});
