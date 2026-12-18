"use client";

import { useState } from "react";
import type { TagSummary } from "@/lib/tags-api";
import { RenameTagDialog } from "./rename-tag-dialog";
import { DeleteTagDialog } from "./delete-tag-dialog";

type ManageTagsListProps = {
  initialTags: TagSummary[];
};

export function ManageTagsList({ initialTags }: ManageTagsListProps) {
  const [tags, setTags] = useState(() =>
    [...initialTags].sort((left, right) => left.name.localeCompare(right.name)),
  );
  const [renameTarget, setRenameTarget] = useState<TagSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TagSummary | null>(null);

  function rename(tagId: string, newName: string): void {
    setTags((current) =>
      [...current.map((tag) => (tag.id === tagId ? { ...tag, name: newName } : tag))].sort(
        (left, right) => left.name.localeCompare(right.name),
      ),
    );
  }

  function remove(tagId: string): void {
    setTags((current) => current.filter((tag) => tag.id !== tagId));
  }

  if (tags.length === 0) {
    return (
      <p
        className="px-5 py-4 text-sm text-[var(--vm-ink-muted)] sm:px-6"
        data-testid="manage-tags-empty"
      >
        You have not created any tags yet.
      </p>
    );
  }

  return (
    <div className="grid gap-2 px-5 py-4 sm:px-6" data-testid="manage-tags-list">
      {tags.map((tag) => (
        <article
          className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-md border border-[var(--vm-line)] bg-[var(--vm-panel)] px-4 py-3"
          data-testid={`manage-tag-row-${tag.id}`}
          key={tag.id}
        >
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--vm-ink)]" data-testid={`manage-tag-name-${tag.id}`}>
              {tag.name}
            </h3>
            <p
              className="mt-0.5 font-mono text-[11px] uppercase text-[var(--vm-ink-muted)]"
              data-testid={`manage-tag-usage-${tag.id}`}
            >
              {`${tag.usageCount} ${tag.usageCount === 1 ? "video" : "videos"}`}
            </p>
          </div>
          <button
            className="rounded-md border border-[var(--vm-line)] px-3 py-1 text-xs text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
            data-testid={`manage-tag-rename-${tag.id}`}
            onClick={() => setRenameTarget(tag)}
            type="button"
          >
            Rename
          </button>
          <button
            className="rounded-md border border-[var(--vm-line)] px-3 py-1 text-xs text-[var(--vm-ink-muted)] hover:border-[var(--vm-error)] hover:text-[var(--vm-error)]"
            data-testid={`manage-tag-delete-${tag.id}`}
            onClick={() => setDeleteTarget(tag)}
            type="button"
          >
            Delete
          </button>
        </article>
      ))}
      {renameTarget ? (
        <RenameTagDialog
          onClose={() => setRenameTarget(null)}
          onRenamed={rename}
          tag={renameTarget}
        />
      ) : null}
      {deleteTarget ? (
        <DeleteTagDialog
          onClose={() => setDeleteTarget(null)}
          onDeleted={remove}
          tag={deleteTarget}
        />
      ) : null}
    </div>
  );
}
