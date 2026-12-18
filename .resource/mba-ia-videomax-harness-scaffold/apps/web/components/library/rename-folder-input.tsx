"use client";

import { useState } from "react";
import { FolderApiError, renameFolder, type FolderSummary } from "@/lib/folders-api";

type RenameFolderInputProps = {
  folder: FolderSummary;
  onCancel: () => void;
  onRenamed: (folder: FolderSummary) => void;
};

export function RenameFolderInput({ folder, onCancel, onRenamed }: RenameFolderInputProps) {
  const [value, setValue] = useState(folder.name);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(): Promise<void> {
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > 80) {
      setError("Folder name must be 1 to 80 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await renameFolder(folder.id, trimmed);
      onRenamed(updated);
    } catch (caught) {
      if (caught instanceof FolderApiError && caught.code === "duplicate_folder_name") {
        setError(`A folder named "${trimmed}" already exists.`);
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to rename folder.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="grid gap-1 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-2 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <input
        aria-label={`Rename folder ${folder.name}`}
        autoFocus
        className="h-8 rounded-md border border-[var(--vm-line)] bg-[var(--vm-paper)] px-2 text-sm text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
        maxLength={80}
        onChange={(event) => {
          setValue(event.currentTarget.value);
          setError("");
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        value={value}
      />
      {error ? <p className="text-xs text-[var(--vm-error)]">{error}</p> : null}
      <div className="flex items-center justify-end gap-2">
        <button
          className="rounded-md px-2 py-1 text-xs text-[var(--vm-ink-muted)]"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="rounded-md bg-[var(--vm-accent)] px-2 py-1 text-xs font-semibold text-[var(--vm-accent-contrast)] disabled:opacity-50"
          disabled={submitting}
          type="submit"
        >
          Save
        </button>
      </div>
    </form>
  );
}
