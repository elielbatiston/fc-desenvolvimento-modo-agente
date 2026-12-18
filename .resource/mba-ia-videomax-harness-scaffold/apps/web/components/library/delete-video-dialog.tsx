"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogDestructiveButtonClass,
} from "@/components/ui/dialog";
import type { VideoSummary } from "@/lib/videos-api";
import { deleteVideo, VideoApiError } from "@/lib/videos-api";

type DeleteVideoDialogProps = {
  video: VideoSummary;
  onClose: () => void;
  onAlreadyDeleted?: () => void;
  onDeleted: (videoId: string) => void;
};

export function DeleteVideoDialog({ video, onClose, onAlreadyDeleted, onDeleted }: DeleteVideoDialogProps) {
  const [guarded, setGuarded] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setGuarded(false), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  async function confirm(): Promise<void> {
    setSubmitting(true);
    try {
      await deleteVideo(video.id);
      onDeleted(video.id);
      onClose();
    } catch (caught) {
      if (caught instanceof VideoApiError && caught.status === 404) {
        setError("This video has already been deleted");
        onDeleted(video.id);
        onAlreadyDeleted?.();
        onClose();
      } else {
        setError(caught instanceof Error ? caught.message : "Unable to delete video.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Delete video">
      <div className="grid gap-4">
        <p className="text-sm leading-6 text-[var(--vm-ink)]">{`Delete '${video.title}'? This cannot be undone.`}</p>
        {error ? <p className="text-sm text-[var(--vm-error)]">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={`${dialogDestructiveButtonClass} disabled:cursor-not-allowed`}
            disabled={guarded || submitting}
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
