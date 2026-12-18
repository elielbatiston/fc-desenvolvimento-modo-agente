import { AppError } from "@/domain/_shared/errors";

export class InvalidSessionTokenError extends AppError {
  readonly code = "invalid_session_token";
  readonly status = 401;

  constructor(value: string) {
    super(`Invalid session token "${value}". Expected a non-empty opaque session token.`);
  }
}

export class InvalidSessionTokenHashError extends AppError {
  readonly code = "invalid_session_token_hash";
  readonly status = 500;

  constructor(value: string) {
    super(`Invalid session token hash "${value}". Expected a 64 character SHA-256 hex string.`);
  }
}
