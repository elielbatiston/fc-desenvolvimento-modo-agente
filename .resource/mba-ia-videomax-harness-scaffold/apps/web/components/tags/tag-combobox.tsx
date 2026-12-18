"use client";

import { useMemo, useState } from "react";
import type { TagSummary } from "@/lib/tags-api";

const TAG_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const MAX_TAGS_PER_VIDEO = 20;

export type SelectedTag = {
  id?: string;
  name: string;
  isNew?: boolean;
};

type TagComboboxProps = {
  availableTags: TagSummary[];
  selected: SelectedTag[];
  onChange: (next: SelectedTag[]) => void;
};

export function TagCombobox({ availableTags, selected, onChange }: TagComboboxProps) {
  const [query, setQuery] = useState("");
  const [warning, setWarning] = useState("");
  const trimmedQuery = query.trim();

  const selectedNames = useMemo(
    () => new Set(selected.map((tag) => tag.name)),
    [selected],
  );

  const suggestions = useMemo(() => {
    const lower = trimmedQuery.toLowerCase();
    return availableTags
      .filter((tag) => !selectedNames.has(tag.name) && tag.name.includes(lower))
      .slice(0, 10);
  }, [availableTags, selectedNames, trimmedQuery]);

  const exactMatch = availableTags.find((tag) => tag.name === trimmedQuery);
  const showCreateOption =
    trimmedQuery.length > 0 &&
    TAG_NAME_PATTERN.test(trimmedQuery) &&
    !exactMatch &&
    !selectedNames.has(trimmedQuery);
  const showInvalidName =
    trimmedQuery.length > 0 && !TAG_NAME_PATTERN.test(trimmedQuery);

  function attempt(next: SelectedTag): void {
    if (selected.length >= MAX_TAGS_PER_VIDEO) {
      setWarning(`A video accepts at most ${MAX_TAGS_PER_VIDEO} tags. Remove one to add another.`);
      return;
    }
    setWarning("");
    onChange([...selected, next]);
    setQuery("");
  }

  function selectExisting(tag: TagSummary): void {
    if (selectedNames.has(tag.name)) return;
    attempt({ id: tag.id, name: tag.name });
  }

  function createInline(): void {
    if (!showCreateOption) return;
    attempt({ name: trimmedQuery, isNew: true });
  }

  function remove(tag: SelectedTag): void {
    onChange(selected.filter((entry) => entry.name !== tag.name));
    setWarning("");
  }

  return (
    <div className="grid gap-3" data-testid="tag-combobox">
      <div className="flex flex-wrap gap-1.5">
        {selected.map((tag) => (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-[var(--vm-line)] bg-[var(--vm-panel)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--vm-ink-muted)]"
            data-testid={`tag-combobox-selected-${tag.name}`}
            key={tag.name}
          >
            {tag.name}
            <button
              aria-label={`Remove tag ${tag.name}`}
              className="rounded-full bg-transparent px-1 text-[var(--vm-ink-faint)] hover:text-[var(--vm-error)]"
              data-testid={`tag-combobox-remove-${tag.name}`}
              onClick={() => remove(tag)}
              type="button"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        className="h-10 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 text-sm text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
        data-testid="tag-combobox-input"
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          setWarning("");
        }}
        placeholder="Type to search or create"
        value={query}
      />
      {warning ? (
        <p className="text-sm text-[var(--vm-error)]" data-testid="tag-combobox-warning">
          {warning}
        </p>
      ) : null}
      {showInvalidName ? (
        <p className="text-sm text-[var(--vm-error)]" data-testid="tag-combobox-invalid">
          Tag names must be lowercase letters, digits, and hyphens only.
        </p>
      ) : null}
      <div className="grid gap-1">
        {suggestions.map((tag) => (
          <button
            className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 py-2 text-left text-sm text-[var(--vm-ink)] hover:border-[var(--vm-accent)]"
            data-testid={`tag-combobox-suggestion-${tag.id}`}
            key={tag.id}
            onClick={() => selectExisting(tag)}
            type="button"
          >
            {tag.name}
          </button>
        ))}
        {showCreateOption ? (
          <button
            className="rounded-md border border-dashed border-[var(--vm-accent)] bg-[var(--vm-surface)] px-3 py-2 text-left text-sm text-[var(--vm-accent)]"
            data-testid="tag-combobox-create"
            onClick={createInline}
            type="button"
          >
            {`Create tag '${trimmedQuery}'`}
          </button>
        ) : null}
      </div>
    </div>
  );
}
