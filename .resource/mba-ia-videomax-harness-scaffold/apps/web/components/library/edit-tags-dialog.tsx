"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  dialogCancelButtonClass,
  dialogPrimaryButtonClass,
} from "@/components/ui/dialog";
import { TagCombobox, type SelectedTag } from "@/components/tags/tag-combobox";
import { listTags, type TagSummary, setVideoTags, TagApiError } from "@/lib/tags-api";
import type { VideoSummary } from "@/lib/videos-api";

type EditTagsDialogProps = {
  video: VideoSummary;
  onClose: () => void;
  onSaved: (videoId: string, tags: Array<{ id: string; name: string }>) => void;
};

export function EditTagsDialog({ video, onClose, onSaved }: EditTagsDialogProps) {
  const [available, setAvailable] = useState<TagSummary[]>([]);
  const [selected, setSelected] = useState<SelectedTag[]>(
    video.tags.map((tag) => ({ id: tag.id, name: tag.name })),
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listTags()
      .then((tags) => {
        if (!cancelled) setAvailable(tags);
      })
      .catch(() => {
        if (!cancelled) setAvailable([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(): Promise<void> {
    setSubmitting(true);
    setError("");
    try {
      const tagIds = selected.filter((tag) => tag.id && !tag.isNew).map((tag) => tag.id ?? "");
      const newTagNames = selected.filter((tag) => !tag.id || tag.isNew).map((tag) => tag.name);
      const result = await setVideoTags(video.id, tagIds, newTagNames);
      onSaved(video.id, result.tags);
      onClose();
    } catch (caught) {
      if (caught instanceof TagApiError) {
        setError(caught.message);
      } else {
        setError(caught instanceof Error ? caught.message : "Unable to save tags.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title="Edit tags">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <p className="text-sm text-[var(--vm-ink-muted)]">{`Tags for '${video.title}'`}</p>
        <TagCombobox availableTags={available} onChange={setSelected} selected={selected} />
        {error ? (
          <p className="text-sm text-[var(--vm-error)]" data-testid="edit-tags-error">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button className={dialogCancelButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={dialogPrimaryButtonClass}
            disabled={submitting}
            data-testid="edit-tags-save"
            type="submit"
          >
            Save
          </button>
        </div>
      </form>
    </Dialog>
  );
}
