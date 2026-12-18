const BACKOFF_SECONDS_BY_ATTEMPT: Record<number, number> = {
  1: 60,
  2: 300,
  3: 900,
};
const MAX = 3;

export class RetryPolicy {
  private constructor(private readonly maximum: number) {}

  static create(): RetryPolicy {
    return new RetryPolicy(MAX);
  }

  get maxAttempts(): number {
    return this.maximum;
  }

  backoffSecondsForAttempt(attemptNumber: number): number {
    const value = BACKOFF_SECONDS_BY_ATTEMPT[attemptNumber];
    if (value === undefined) {
      throw new Error(
        `Invalid attempt number "${attemptNumber}". Expected 1, 2, or 3 for backoff schedule.`,
      );
    }
    return value;
  }

  nextAttemptAt(now: Date, attemptNumber: number): Date {
    return new Date(now.getTime() + this.backoffSecondsForAttempt(attemptNumber) * 1000);
  }

  isExhausted(attemptNumber: number): boolean {
    return attemptNumber >= this.maximum;
  }
}
