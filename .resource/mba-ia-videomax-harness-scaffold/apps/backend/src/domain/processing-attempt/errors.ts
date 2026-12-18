import { AppError } from "@/domain/_shared/errors";

export class InvalidAttemptOutcomeError extends AppError {
  readonly code = "invalid_attempt_outcome";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid attempt outcome "${value}". Expected one of: succeeded, failed, transient_failed.`);
  }
}
