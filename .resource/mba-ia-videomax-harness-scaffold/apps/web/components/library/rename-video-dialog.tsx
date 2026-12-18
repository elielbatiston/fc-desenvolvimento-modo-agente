"use client";

import { useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogPrimaryButtonClass,
} from "@/components/ui/dialog";
import type { VideoSummary } from "@/lib/videos-api";
import { renameVideo } from "@/lib/videos-api";

type RenameVideoDialogProps = {
  video: VideoSummary;
  onClose: () => void;
  onRenamed: (videoId: string, title: string) => void;
};

export function RenameVideoDialog({ video, onClose, onRenamed }: RenameVideoDialogProps) {
  const [title, setTitle] = useState(video.title);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(): Promise<void> {
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setError("Title cannot be empty");
      return;
    }
    if (trimmed.length > 200) {
      setError("Title must be at most 200 characters");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await renameVideo(video.id, trimmed);
      onRenamed(video.id, updated.title);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to rename video.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Rename video">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-2 text-sm text-[var(--vm-ink-muted)]">
          Title
          <input
            autoFocus
            className="h-10 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
            maxLength={220}
            onChange={(event) => {
              setTitle(event.currentTarget.value);
              setError("");
            }}
            value={title}
          />
        </label>
        {error ? <p className="text-sm text-[var(--vm-error)]">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button className={dialogPrimaryButtonClass} disabled={submitting} type="submit">
            Save
          </button>
        </div>
      </form>
    </Dialog>
  );
}
