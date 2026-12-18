export type AuthFieldErrors = Partial<Record<"name" | "email" | "password" | "passwordConfirmation", string>>;

export type AuthFormError = {
  message: string;
  fieldErrors?: AuthFieldErrors;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export async function registerAccount(payload: RegisterPayload): Promise<AuthFormError | null> {
  const fieldErrors = validateRegisterPayload(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return { message: "Check the highlighted fields.", fieldErrors };
  }

  return submitAuthRequest("/api/auth/register", {
    name: payload.name,
    email: payload.email,
    password: payload.password,
    passwordConfirmation: payload.passwordConfirmation,
  });
}

export async function loginAccount(payload: LoginPayload): Promise<AuthFormError | null> {
  return submitAuthRequest("/api/auth/login", payload);
}

export async function logoutAccount(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

export function validateRegisterPayload(payload: RegisterPayload): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (payload.name.trim().length === 0) errors.name = "Enter your full name.";
  if (!payload.email.includes("@")) errors.email = "Enter a valid email address.";
  if (payload.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (!/[A-Za-z]/.test(payload.password)) {
    errors.password = "Password must contain at least one letter.";
  } else if (!/[0-9]/.test(payload.password)) {
    errors.password = "Password must contain at least one number.";
  }
  if (payload.password !== payload.passwordConfirmation) {
    errors.passwordConfirmation = "Passwords must match.";
  }
  return errors;
}

async function submitAuthRequest(path: string, payload: Record<string, string>): Promise<AuthFormError | null> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (response.ok) return null;

  const body = await response.json() as { code?: unknown; message?: unknown };
  const message = typeof body.message === "string" ? body.message : "Authentication failed.";
  if (body.code === "weak_password") return { message, fieldErrors: { password: message } };
  if (body.code === "email_already_exists") return { message, fieldErrors: { email: message } };
  return { message };
}
