import { describe, expect, it } from "vitest";
import { ProcessingAttempt } from "./processing-attempt.entity";

describe("ProcessingAttempt", () => {
  it("records_succeeded_attempt", () => {
    const startedAt = new Date("2026-05-02T20:00:00Z");
    const endedAt = new Date("2026-05-02T20:00:30Z");
    const attempt = ProcessingAttempt.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      stage: "transcribe",
      attemptNumber: 1,
      outcome: "succeeded",
      failureReason: null,
      startedAt,
      endedAt,
    });
    expect(attempt.outcome).toBe("succeeded");
    expect(attempt.attemptNumber).toBe(1);
    expect(attempt.failureReason).toBeNull();
    expect(attempt.startedAt).toEqual(startedAt);
    expect(attempt.endedAt).toEqual(endedAt);
  });

  it("records_failed_attempt_with_reason", () => {
    const attempt = ProcessingAttempt.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      stage: "transcribe",
      attemptNumber: 2,
      outcome: "transient_failed",
      failureReason: "Whisper timeout",
      startedAt: new Date(),
      endedAt: new Date(),
    });
    expect(attempt.outcome).toBe("transient_failed");
    expect(attempt.failureReason).toBe("Whisper timeout");
  });
});
