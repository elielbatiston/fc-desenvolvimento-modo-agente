"use client";

import { useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogDestructiveButtonClass,
} from "@/components/ui/dialog";
import { deleteTag, TagApiError } from "@/lib/tags-api";

type DeleteTagDialogProps = {
  tag: { id: string; name: string; usageCount: number };
  onClose: () => void;
  onDeleted: (tagId: string) => void;
};

export function DeleteTagDialog({ tag, onClose, onDeleted }: DeleteTagDialogProps) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function confirm(): Promise<void> {
    setSubmitting(true);
    try {
      await deleteTag(tag.id);
      onDeleted(tag.id);
      onClose();
    } catch (caught) {
      if (caught instanceof TagApiError && caught.status === 404) {
        onDeleted(tag.id);
        onClose();
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to delete tag.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Delete tag">
      <div className="grid gap-4">
        <p
          className="text-sm leading-6 text-[var(--vm-ink)]"
          data-testid="delete-tag-confirm-copy"
        >
          {`Delete tag '${tag.name}'? It will be removed from ${tag.usageCount} ${
            tag.usageCount === 1 ? "video" : "videos"
          }.`}
        </p>
        {error ? (
          <p className="text-sm text-[var(--vm-error)]" data-testid="delete-tag-error">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={dialogDestructiveButtonClass}
            data-testid="delete-tag-confirm"
            disabled={submitting}
            onClick={confirm}
            type="button"
          >
            Delete
          </button>
        </div>
      </div>
    </Dialog>
  );
}
