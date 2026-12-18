"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteAdminUser } from "@/lib/admin-api";

const DELETE_GUARD_MS = 1000;

type DeleteUserDialogProps = {
  user: { id: string; email: string };
  onClose(): void;
  onSubmit?(payload: { id: string; confirmEmail: string }): Promise<void>;
};

export function DeleteUserDialog({ user, onClose, onSubmit }: DeleteUserDialogProps) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardElapsed, setGuardElapsed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handle = setTimeout(() => setGuardElapsed(true), DELETE_GUARD_MS);
    inputRef.current?.focus();
    return () => clearTimeout(handle);
  }, []);

  const matches = typed === user.email;
  const disabled = submitting || !matches || !guardElapsed;

  async function handleConfirm() {
    if (disabled) return;
    setSubmitting(true);
    setError(null);
    if (onSubmit) {
      await onSubmit({ id: user.id, confirmEmail: typed });
      setSubmitting(false);
      onClose();
      return;
    }
    const failure = await deleteAdminUser(user.id, typed);
    setSubmitting(false);
    if (failure) {
      setError(failure.message);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-6 shadow-[var(--vm-shadow-lg)]"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <h2 id="delete-user-title" className="text-lg font-semibold">
          Delete {user.email}?
        </h2>
        <p className="text-sm text-[var(--vm-ink-muted)]">
          This will permanently remove the user, every uploaded video, and any tags or folders the
          account owns. This cannot be undone.
        </p>
        <label className="flex flex-col gap-1 text-xs font-mono uppercase tracking-[0.18em] text-[var(--vm-ink-faint)]">
          Type the user&apos;s email to confirm
          <input
            ref={inputRef}
            type="email"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={user.email}
            data-testid="delete-confirm-input"
            autoComplete="off"
            className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-sunken)] px-3 py-2 text-sm font-mono normal-case tracking-normal text-[var(--vm-ink)] placeholder:text-[var(--vm-ink-faint)] focus:border-[var(--vm-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--vm-accent-low)]"
          />
        </label>
        {error && (
          <p className="rounded-md border border-[var(--vm-error)] bg-[var(--vm-error-bg)] px-3 py-2 text-xs text-[var(--vm-error)]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 py-2 text-sm text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={disabled}
            aria-disabled={disabled}
            data-testid="confirm-delete"
            className="rounded-md bg-[var(--vm-error)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--vm-error)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
