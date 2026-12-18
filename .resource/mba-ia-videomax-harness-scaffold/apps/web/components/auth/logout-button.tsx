"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { logoutAccount } from "@/lib/auth-api";

export function LogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick(): void {
    startTransition(() => {
      void logoutAccount().finally(() => {
        router.push("/");
        router.refresh();
      });
    });
  }

  return (
    <button
      className="h-9 rounded-md border border-[var(--vm-line-strong)] bg-[var(--vm-surface)] px-4 text-sm font-medium text-[var(--vm-ink)] transition-colors hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vm-focus)] disabled:cursor-not-allowed disabled:opacity-70"
      disabled={isPending}
      onClick={handleClick}
      type="button"
    >
      {isPending ? "Signing out..." : "Log out"}
    </button>
  );
}
