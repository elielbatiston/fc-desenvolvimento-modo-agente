"use client";

import type { TagSummary } from "@/lib/tags-api";

type TagFilterRowProps = {
  tags: TagSummary[];
  selectedTagIds: string[];
  onToggle: (tagId: string) => void;
  onClear: () => void;
};

export function TagFilterRow({ tags, selectedTagIds, onToggle, onClear }: TagFilterRowProps) {
  if (tags.length === 0) return null;
  const sorted = [...tags].sort((left, right) => left.name.localeCompare(right.name));
  const selected = new Set(selectedTagIds);

  return (
    <div
      aria-label="Filter videos by tag"
      className="flex flex-wrap items-center gap-2 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-5 py-3 sm:px-6"
      data-testid="tag-filter-row"
    >
      {sorted.map((tag) => {
        const active = selected.has(tag.id);
        return (
          <button
            aria-label={`Filter by ${tag.name}`}
            aria-pressed={active}
            className={pillClass(active)}
            data-testid={`tag-filter-pill-${tag.id}`}
            data-tag-id={tag.id}
            data-tag-name={tag.name}
            data-active={active ? "true" : "false"}
            key={tag.id}
            onClick={() => onToggle(tag.id)}
            type="button"
          >
            {tag.name}
          </button>
        );
      })}
      {selected.size > 0 ? (
        <button
          className="ml-auto rounded-full border border-[var(--vm-line)] px-3 py-1 font-mono text-[11px] uppercase text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
          data-testid="tag-filter-clear"
          onClick={onClear}
          type="button"
        >
          Clear tags
        </button>
      ) : null}
    </div>
  );
}

function pillClass(active: boolean): string {
  const base =
    "rounded-full border px-3 py-1 font-mono text-[11px] uppercase transition";
  if (active) {
    return `${base} border-[var(--vm-accent)] bg-[var(--vm-accent)] text-[var(--vm-accent-contrast)]`;
  }
  return `${base} border-[var(--vm-line)] bg-[var(--vm-surface)] text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]`;
}
