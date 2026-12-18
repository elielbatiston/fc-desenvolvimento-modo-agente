"use client";

import type { ReactNode } from "react";

export const dialogCancelButtonClass =
  "h-10 rounded-md border border-[var(--vm-line)] px-4 text-sm";

export const dialogPrimaryButtonClass =
  "h-10 rounded-md bg-[var(--vm-accent)] px-4 text-sm font-semibold text-[var(--vm-accent-contrast)] disabled:opacity-50";

export const dialogDestructiveButtonClass =
  "h-10 rounded-md bg-[var(--vm-error)] px-4 text-sm font-semibold text-white disabled:opacity-50";

type DialogProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export function Dialog({ title, children, onClose }: DialogProps) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" onMouseDown={onClose}>
      <section
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-5 shadow-[var(--vm-shadow-md)]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="mb-4 flex items-center gap-3">
          <h2 className="text-base font-semibold text-[var(--vm-ink)]">{title}</h2>
          <button
            aria-label="Close"
            className="ml-auto text-xl leading-none text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
