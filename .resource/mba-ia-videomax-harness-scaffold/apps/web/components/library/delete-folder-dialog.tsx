"use client";

import { useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogDestructiveButtonClass,
} from "@/components/ui/dialog";
import { deleteFolder, FolderApiError, type FolderSummary } from "@/lib/folders-api";

type DeleteFolderDialogProps = {
  folder: FolderSummary;
  onClose: () => void;
  onDeleted: () => void;
};

export function DeleteFolderDialog({ folder, onClose, onDeleted }: DeleteFolderDialogProps) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function confirm(): Promise<void> {
    setSubmitting(true);
    try {
      await deleteFolder(folder.id);
      onDeleted();
      onClose();
    } catch (caught) {
      if (caught instanceof FolderApiError && caught.status === 404) {
        onDeleted();
        onClose();
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to delete folder.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Delete folder">
      <div className="grid gap-4">
        <p className="text-sm leading-6 text-[var(--vm-ink)]">
          {`Delete folder '${folder.name}'? Its videos will move to Unfiled.`}
        </p>
        {error ? <p className="text-sm text-[var(--vm-error)]">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={dialogDestructiveButtonClass}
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
