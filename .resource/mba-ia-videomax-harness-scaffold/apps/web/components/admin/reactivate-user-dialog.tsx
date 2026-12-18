"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reactivateAdminUser } from "@/lib/admin-api";

type ReactivateUserDialogProps = {
  user: { id: string; email: string };
  onClose(): void;
};

export function ReactivateUserDialog({ user, onClose }: ReactivateUserDialogProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);
    const failure = await reactivateAdminUser(user.id);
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
        aria-labelledby="reactivate-user-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-6 shadow-[var(--vm-shadow-lg)]"
      >
        <h2 id="reactivate-user-title" className="text-lg font-semibold">
          Reactivate user
        </h2>
        <p className="text-sm text-[var(--vm-ink-muted)]">
          Restore login access for <span className="font-mono text-[var(--vm-ink)]">{user.email}</span>?
        </p>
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
            disabled={submitting}
            data-testid="confirm-reactivate"
            className="rounded-md bg-[var(--vm-accent)] px-3 py-2 text-sm font-semibold text-[var(--vm-accent-contrast)] hover:bg-[var(--vm-accent-strong)] disabled:opacity-60"
          >
            {submitting ? "Reactivating…" : "Reactivate"}
          </button>
        </div>
      </div>
    </div>
  );
}
