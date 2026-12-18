"use client";

import { useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogPrimaryButtonClass,
} from "@/components/ui/dialog";
import type { VideoSummary } from "@/lib/videos-api";
import { updateVideoDescription } from "@/lib/videos-api";

type EditDescriptionDialogProps = {
  video: VideoSummary;
  onClose: () => void;
  onUpdated: (videoId: string, description: string) => void;
};

export function EditDescriptionDialog({ video, onClose, onUpdated }: EditDescriptionDialogProps) {
  const [description, setDescription] = useState(video.description);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(): Promise<void> {
    const trimmed = description.trim();
    if (trimmed.length > 2000) {
      setError("Description must be at most 2000 characters");
      return;
    }
    setSubmitting(true);
    try {
      const updated = await updateVideoDescription(video.id, trimmed);
      onUpdated(video.id, updated.description);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update description.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Edit description">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-2 text-sm text-[var(--vm-ink-muted)]">
          Description
          <textarea
            className="min-h-36 resize-y rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] p-3 text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
            maxLength={2000}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              setError("");
            }}
            value={description}
          />
        </label>
        <div className="flex items-center">
          <p className="font-mono text-[11px] text-[var(--vm-ink-faint)]">{description.trim().length} / 2000</p>
          {error ? <p className="ml-auto text-sm text-[var(--vm-error)]">{error}</p> : null}
        </div>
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
