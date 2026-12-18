import { describe, expect, it } from "vitest";
import { Session } from "./session.entity";

const tokenHash = "a".repeat(64);

describe("Session", () => {
  it("reports_active_session_before_expiry", () => {
    const session = Session.create({
      userId: "user-1",
      tokenHash,
      expiresAt: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(session.isActive(new Date("2026-05-02T00:00:00.000Z"))).toBe(true);
  });

  it("reports_expired_or_revoked_session_inactive", () => {
    const expired = Session.create({
      userId: "user-1",
      tokenHash,
      expiresAt: new Date("2026-05-01T00:00:00.000Z"),
    });
    const revoked = Session.create({
      userId: "user-1",
      tokenHash: "b".repeat(64),
      expiresAt: new Date("2026-06-01T00:00:00.000Z"),
    });

    revoked.revoke(new Date("2026-05-02T00:00:00.000Z"));

    expect(expired.isActive(new Date("2026-05-02T00:00:00.000Z"))).toBe(false);
    expect(revoked.isActive(new Date("2026-05-02T00:00:00.000Z"))).toBe(false);
    expect(() => JSON.stringify(revoked)).toThrow("Do not serialize Session directly.");
  });
});
