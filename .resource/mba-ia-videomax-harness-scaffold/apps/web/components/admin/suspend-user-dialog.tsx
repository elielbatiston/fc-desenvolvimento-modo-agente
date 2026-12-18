"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { suspendAdminUser } from "@/lib/admin-api";

type SuspendUserDialogProps = {
  user: { id: string; email: string };
  onClose(): void;
};

export function SuspendUserDialog({ user, onClose }: SuspendUserDialogProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);
    const failure = await suspendAdminUser(user.id);
    setSubmitting(false);
    if (failure) {
      setError(failure.message);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <DialogShell title="Suspend user" onClose={onClose}>
      <p className="text-sm text-[var(--vm-ink-muted)]">
        Suspend <span className="font-mono text-[var(--vm-ink)]">{user.email}</span>? Their active
        sessions will be invalidated.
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
          data-testid="confirm-suspend"
          className="rounded-md bg-[var(--vm-accent)] px-3 py-2 text-sm font-semibold text-[var(--vm-accent-contrast)] hover:bg-[var(--vm-accent-strong)] disabled:opacity-60"
        >
          {submitting ? "Suspending…" : "Suspend"}
        </button>
      </div>
    </DialogShell>
  );
}

function DialogShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose(): void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="suspend-user-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-6 shadow-[var(--vm-shadow-lg)]"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <h2 id="suspend-user-title" className="text-lg font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
