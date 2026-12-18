"use client";

import type { VideoSort } from "@/lib/videos-api";

type SortControlProps = {
  value: VideoSort;
  onChange: (value: VideoSort) => void;
};

export function SortControl({ value, onChange }: SortControlProps) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] text-[var(--vm-ink-faint)]">
      Sort
      <select
        className="h-9 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 text-sm normal-case tracking-normal text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
        onChange={(event) => onChange(event.currentTarget.value as VideoSort)}
        value={value}
      >
        <option value="recent">Most recent</option>
        <option value="oldest">Oldest</option>
        <option value="title-asc">Title A-Z</option>
      </select>
    </label>
  );
}
