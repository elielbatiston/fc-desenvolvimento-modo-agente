import { describe, expect, it } from "vitest";
import { Email } from "./email.vo";

describe("Email", () => {
  it("normalizes_valid_email_to_lowercase", () => {
    expect(Email.create("  Camila@Studio.co ").value).toBe("camila@studio.co");
  });

  it("rejects_invalid_email_with_offending_value", () => {
    expect(() => Email.create("not-email")).toThrow(
      'Invalid email "not-email". Expected a valid email address.',
    );
  });
});
