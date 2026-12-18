import { AppError } from "@/domain/_shared/errors";

export class InvalidEmailError extends AppError {
  readonly code = "invalid_email";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid email "${value}". Expected a valid email address.`);
  }
}

export class InvalidFullNameError extends AppError {
  readonly code = "invalid_full_name";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid full name "${value}". Expected 1 to 120 non-empty characters.`);
  }
}

export class InvalidPasswordHashError extends AppError {
  readonly code = "invalid_password_hash";
  readonly status = 500;

  constructor(value: string) {
    super(`Invalid password hash "${value}". Expected a trusted non-empty hash string.`);
  }
}

export class WeakPasswordError extends AppError {
  readonly code = "weak_password";
  readonly status = 422;

  constructor(rule: "minimum_length" | "letter" | "number", value: string) {
    super(passwordMessage(rule, value));
  }
}

export class DuplicateEmailError extends AppError {
  readonly code = "email_already_exists";
  readonly status = 409;

  constructor(email: string) {
    super(`An account with this email already exists — try logging in`);
    this.email = email;
  }

  private readonly email: string;
}

export class InvalidCredentialsError extends AppError {
  readonly code = "invalid_credentials";
  readonly status = 401;

  constructor() {
    super("Invalid email or password");
  }
}

export class AccountSuspendedError extends AppError {
  readonly code = "account_suspended";
  readonly status = 403;

  constructor() {
    super("This account has been suspended");
  }
}

export class UserNotFoundError extends AppError {
  readonly code = "user_not_found";
  readonly status = 404;

  constructor(id: string) {
    super(`User "${id}" was not found. Expected an existing user id.`);
  }
}

export class AlreadySuspendedUserError extends AppError {
  readonly code = "user_already_suspended";
  readonly status = 409;

  constructor(id: string) {
    super(`User "${id}" is already suspended. Expected an active user.`);
  }
}

export class AlreadyActiveUserError extends AppError {
  readonly code = "user_already_active";
  readonly status = 409;

  constructor(id: string) {
    super(`User "${id}" is already active. Expected a suspended user.`);
  }
}

export class AdminAccessDeniedError extends AppError {
  readonly code = "not_found";
  readonly status = 404;

  constructor() {
    super("Not found");
  }
}

export class AdminSelfActionForbiddenError extends AppError {
  readonly code = "admin_self_action_forbidden";
  readonly status = 400;

  constructor() {
    super("You cannot suspend or delete your own admin account");
  }
}

export class LastAdminCannotBeDeletedError extends AppError {
  readonly code = "last_admin_cannot_be_deleted";
  readonly status = 409;

  constructor() {
    super("The system always keeps at least one admin account");
  }
}

export class ConfirmEmailMismatchError extends AppError {
  readonly code = "confirm_email_mismatch";
  readonly status = 400;

  constructor(typed: string, expected: string) {
    super(
      `Invalid confirmation email "${typed}". Expected exact match of target email "${expected}".`,
    );
  }
}

function passwordMessage(rule: "minimum_length" | "letter" | "number", value: string): string {
  if (rule === "minimum_length") {
    return `Weak password "${value}". Password must be at least 8 characters.`;
  }

  if (rule === "letter") {
    return `Weak password "${value}". Password must contain at least one letter.`;
  }

  return `Weak password "${value}". Password must contain at least one number.`;
}
