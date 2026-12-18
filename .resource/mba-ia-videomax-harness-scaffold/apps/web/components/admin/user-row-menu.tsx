"use client";

import { useState } from "react";
import type { AdminUserRow } from "@/lib/admin-api";
import { SuspendUserDialog } from "./suspend-user-dialog";
import { ReactivateUserDialog } from "./reactivate-user-dialog";
import { DeleteUserDialog } from "./delete-user-dialog";

type UserRowMenuProps = {
  user: AdminUserRow;
  selfId: string;
};

type ActiveDialog = "suspend" | "reactivate" | "delete" | null;

export function UserRowMenu({ user, selfId }: UserRowMenuProps) {
  const [open, setOpen] = useState<ActiveDialog>(null);
  const isSelf = user.id === selfId;

  return (
    <div className="flex items-center justify-end gap-2">
      {user.status === "active" && (
        <button
          type="button"
          onClick={() => setOpen("suspend")}
          disabled={isSelf}
          data-testid={`row-suspend-${user.email}`}
          className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)] disabled:opacity-40"
        >
          Suspend
        </button>
      )}
      {user.status === "suspended" && (
        <button
          type="button"
          onClick={() => setOpen("reactivate")}
          data-testid={`row-reactivate-${user.email}`}
          className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]"
        >
          Reactivate
        </button>
      )}
      <button
        type="button"
        onClick={() => setOpen("delete")}
        disabled={isSelf}
        data-testid={`row-delete-${user.email}`}
        className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--vm-error)] hover:text-[var(--vm-error)] disabled:opacity-40"
      >
        Delete
      </button>

      {open === "suspend" && (
        <SuspendUserDialog user={user} onClose={() => setOpen(null)} />
      )}
      {open === "reactivate" && (
        <ReactivateUserDialog user={user} onClose={() => setOpen(null)} />
      )}
      {open === "delete" && <DeleteUserDialog user={user} onClose={() => setOpen(null)} />}
    </div>
  );
}
