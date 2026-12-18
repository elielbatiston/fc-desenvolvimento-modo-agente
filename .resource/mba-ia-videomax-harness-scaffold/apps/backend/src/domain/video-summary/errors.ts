import { AppError } from "@/domain/_shared/errors";

export class InvalidSummaryError extends AppError {
  readonly code = "invalid_summary";
  readonly status = 400;

  constructor(value: string, expectedShape: string) {
    super(`Invalid summary "${value}". Expected ${expectedShape}.`);
  }
}

export class MalformedSummaryResponseError extends AppError {
  readonly code = "malformed_summary_response";
  readonly status = 502;

  constructor(value: string) {
    super(`Malformed summary response: ${value}. Expected { overview: string, key_topics: string[] }.`);
  }
}
