"use client";

import { useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogPrimaryButtonClass,
} from "@/components/ui/dialog";
import { renameTag, TagApiError } from "@/lib/tags-api";

type RenameTagDialogProps = {
  tag: { id: string; name: string };
  onClose: () => void;
  onRenamed: (tagId: string, newName: string) => void;
};

const TAG_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

export function RenameTagDialog({ tag, onClose, onRenamed }: RenameTagDialogProps) {
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(): Promise<void> {
    const trimmed = name.trim();
    if (!TAG_NAME_PATTERN.test(trimmed)) {
      setError("Names must be lowercase letters, digits, and internal hyphens only.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await renameTag(tag.id, trimmed);
      onRenamed(tag.id, result.name);
      onClose();
    } catch (caught) {
      if (caught instanceof TagApiError) {
        setError(caught.message);
      } else {
        setError(caught instanceof Error ? caught.message : "Unable to rename tag.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Rename tag">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-2 text-sm text-[var(--vm-ink-muted)]">
          New name
          <input
            autoFocus
            className="h-10 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
            data-testid="rename-tag-input"
            maxLength={40}
            onChange={(event) => {
              setName(event.currentTarget.value);
              setError("");
            }}
            value={name}
          />
        </label>
        {error ? (
          <p className="text-sm text-[var(--vm-error)]" data-testid="rename-tag-error">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={dialogPrimaryButtonClass}
            data-testid="rename-tag-save"
            disabled={submitting}
            type="submit"
          >
            Save
          </button>
        </div>
      </form>
    </Dialog>
  );
}
