"use client";

import type { LibraryViewMode } from "@/lib/preferences-api";

type ViewModeToggleProps = {
  value: LibraryViewMode;
  onChange: (value: LibraryViewMode) => void;
};

export function ViewModeToggle({ value, onChange }: ViewModeToggleProps) {
  return (
    <div aria-label="Library view mode" className="flex overflow-hidden rounded-md border border-[var(--vm-line)]">
      <button
        aria-pressed={value === "grid"}
        className={buttonClass(value === "grid")}
        onClick={() => onChange("grid")}
        title="Grid view"
        type="button"
      >
        ▦
      </button>
      <button
        aria-pressed={value === "list"}
        className={buttonClass(value === "list")}
        onClick={() => onChange("list")}
        title="List view"
        type="button"
      >
        ☰
      </button>
    </div>
  );
}

function buttonClass(active: boolean): string {
  return [
    "h-9 w-10 text-sm transition",
    active
      ? "bg-[var(--vm-accent-low)] text-[var(--vm-accent)]"
      : "bg-[var(--vm-surface)] text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]",
  ].join(" ");
}
