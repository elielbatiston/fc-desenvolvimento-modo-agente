import type { ReactNode } from "react";

type SummarySlotProps = {
  children?: ReactNode;
};

export function SummarySlot({ children }: SummarySlotProps) {
  return (
    <section
      data-slot="summary"
      className="rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-5"
    >
      {children ?? (
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--vm-ink-faint)]">
          Summary
        </p>
      )}
    </section>
  );
}
