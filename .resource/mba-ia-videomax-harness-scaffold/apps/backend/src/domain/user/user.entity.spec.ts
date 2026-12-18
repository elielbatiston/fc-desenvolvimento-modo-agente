import { describe, expect, it } from "vitest";
import { UserNotFoundError } from "./errors";
import { User } from "./user.entity";

describe("User", () => {
  it("creates_user_with_active_non_admin_defaults", () => {
    const user = User.create({
      name: "Camila Rocha",
      email: "Camila@Studio.co",
      passwordHash: "hash",
    });

    expect(user.email).toBe("camila@studio.co");
    expect(user.name).toBe("Camila Rocha");
    expect(user.status).toBe("active");
    expect(user.isAdmin).toBe(false);
    expect(user.lastLoginAt).toBeNull();
    expect(() => JSON.stringify(user)).toThrow("Do not serialize User directly.");
  });

  it("records_successful_login_timestamp", () => {
    const user = User.create({ name: "A", email: "a@example.com", passwordHash: "hash" });
    const loggedInAt = new Date("2026-05-02T18:00:00.000Z");

    user.recordSuccessfulLogin(loggedInAt);

    expect(user.lastLoginAt).toEqual(loggedInAt);
    expect(user.updatedAt).toEqual(loggedInAt);
  });

  it("suspends_active_user", () => {
    const user = User.create({ name: "Active", email: "active@example.com", passwordHash: "hash" });
    const at = new Date("2026-05-03T09:00:00.000Z");

    user.suspend(at);

    expect(user.status).toBe("suspended");
    expect(user.updatedAt).toEqual(at);
  });

  it("rejects_suspend_when_already_suspended", () => {
    const user = User.create({ name: "U", email: "u@example.com", passwordHash: "hash" });
    user.suspend();
    expect(() => user.suspend()).toThrow(/already suspended/i);
  });

  it("reactivates_suspended_user", () => {
    const user = User.create({ name: "U", email: "u@example.com", passwordHash: "hash" });
    user.suspend();
    const at = new Date("2026-05-04T10:00:00.000Z");

    user.reactivate(at);

    expect(user.status).toBe("active");
    expect(user.updatedAt).toEqual(at);
  });

  it("rejects_reactivate_when_already_active", () => {
    const user = User.create({ name: "U", email: "u@example.com", passwordHash: "hash" });
    expect(() => user.reactivate()).toThrow(/already active/i);
  });

  it("reports_user_not_found_with_expected_shape", () => {
    expect(new UserNotFoundError("missing-user").message).toBe(
      'User "missing-user" was not found. Expected an existing user id.',
    );
  });
});
