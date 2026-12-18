"use client";

import { useState } from "react";
import { createFolder, FolderApiError, type FolderSummary } from "@/lib/folders-api";

type NewFolderInputProps = {
  existingNames: string[];
  onCreated: (folder: FolderSummary) => void;
};

export function NewFolderInput({ existingNames, onCreated }: NewFolderInputProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(): Promise<void> {
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > 80) {
      setError("Folder name must be 1 to 80 characters.");
      return;
    }
    if (existingNames.some((name) => name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`A folder named "${trimmed}" already exists.`);
      return;
    }
    setSubmitting(true);
    try {
      const folder = await createFolder(trimmed);
      onCreated(folder);
      setEditing(false);
      setValue("");
      setError("");
    } catch (caught) {
      if (caught instanceof FolderApiError && caught.code === "duplicate_folder_name") {
        setError(`A folder named "${trimmed}" already exists.`);
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to create folder.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!editing) {
    return (
      <button
        className="rounded-md border border-dashed border-[var(--vm-line)] px-3 py-2 text-left text-xs text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
        onClick={() => {
          setEditing(true);
          setError("");
        }}
        type="button"
      >
        + New folder
      </button>
    );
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
        aria-label="New folder name"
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
            setEditing(false);
            setValue("");
            setError("");
          }
        }}
        value={value}
      />
      {error ? <p className="text-xs text-[var(--vm-error)]">{error}</p> : null}
      <div className="flex items-center justify-end gap-2">
        <button
          className="rounded-md px-2 py-1 text-xs text-[var(--vm-ink-muted)]"
          onClick={() => {
            setEditing(false);
            setValue("");
            setError("");
          }}
          type="button"
        >
          Cancel
        </button>
        <button
          className="rounded-md bg-[var(--vm-accent)] px-2 py-1 text-xs font-semibold text-[var(--vm-accent-contrast)] disabled:opacity-50"
          disabled={submitting}
          type="submit"
        >
          Create
        </button>
      </div>
    </form>
  );
}
