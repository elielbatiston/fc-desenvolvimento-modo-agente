"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { registerAccount, type AuthFieldErrors } from "@/lib/auth-api";
import { FormField } from "@/components/ui/form-field";

export function RegisterForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFormError(null);
    setFieldErrors({});

    startTransition(() => {
      void registerAccount({
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        passwordConfirmation: String(form.get("passwordConfirmation") ?? ""),
      }).then((error) => {
        if (error) {
          setFormError(error.message);
          setFieldErrors(error.fieldErrors ?? {});
          return;
        }
        router.push("/app");
        router.refresh();
      });
    });
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {formError ? (
        <p className="rounded-md border border-[var(--vm-error)] bg-[var(--vm-error-bg)] px-3 py-2 text-sm text-[var(--vm-ink)]">
          {formError}
        </p>
      ) : null}
      <FormField
        id="register-name"
        name="name"
        label="Full name"
        autoComplete="name"
        error={fieldErrors.name}
      />
      <FormField
        id="register-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={fieldErrors.email}
      />
      <FormField
        id="register-password"
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="8+ characters with at least one letter and one number"
        error={fieldErrors.password}
      />
      <FormField
        id="register-password-confirmation"
        name="passwordConfirmation"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        error={fieldErrors.passwordConfirmation}
      />
      <button
        className="mt-1 h-11 rounded-md border border-[var(--vm-accent-strong)] bg-[var(--vm-accent)] px-4 text-sm font-semibold text-[var(--vm-accent-contrast)] shadow-[var(--vm-shadow-sm)] transition-colors hover:bg-[var(--vm-accent-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vm-focus)] disabled:cursor-not-allowed disabled:opacity-70"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Creating..." : "Create account"}
      </button>
    </form>
  );
}
