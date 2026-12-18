export abstract class AppError extends Error {
  abstract readonly code: string;
  abstract readonly status: number;
}

export class UnexpectedAppError extends AppError {
  readonly code = "unexpected";
  readonly status = 500;

  constructor(message: string) {
    super(message);
  }
}

export class InvalidInputError extends AppError {
  readonly code = "invalid_input";
  readonly status = 400;

  constructor(value: string, expectedShape: string) {
    super(`Invalid input "${value}". Expected ${expectedShape}.`);
  }
}

export class UnauthenticatedError extends AppError {
  readonly code = "unauthenticated";
  readonly status = 401;

  constructor() {
    super("Authentication is required. Expected an active session_token cookie.");
  }
}
