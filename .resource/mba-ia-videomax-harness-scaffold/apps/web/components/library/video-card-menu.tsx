"use client";

import { useState } from "react";
import { videoDetailHref } from "@/lib/routes";
import type { VideoSummary } from "@/lib/videos-api";

type VideoCardMenuProps = {
  video: VideoSummary;
  onRename: (video: VideoSummary) => void;
  onDescribe: (video: VideoSummary) => void;
  onMove: (video: VideoSummary) => void;
  onDelete: (video: VideoSummary) => void;
  onRetry: (video: VideoSummary) => void;
  onEditTags: (video: VideoSummary) => void;
};

export function VideoCardMenu({
  video,
  onRename,
  onDescribe,
  onMove,
  onDelete,
  onRetry,
  onEditTags,
}: VideoCardMenuProps) {
  const [open, setOpen] = useState(false);

  function run(action: (video: VideoSummary) => void): void {
    setOpen(false);
    action(video);
  }

  return (
    <details className="relative" onClick={(event) => event.stopPropagation()} open={open}>
      <summary
        aria-label={`Actions for ${video.title}`}
        className="inline-flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] text-sm text-[var(--vm-ink-muted)] transition hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
        onClick={(event) => {
          event.preventDefault();
          setOpen((current) => !current);
        }}
        title={`Actions for ${video.title}`}
      >
        •••
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-md border border-[var(--vm-line)] bg-[var(--vm-panel)] py-1 shadow-[var(--vm-shadow-md)]">
        <a className={itemClass()} href={videoDetailHref(video.id)}>
          Open
        </a>
        <button className={itemClass()} onClick={() => run(onRename)} type="button">
          Rename
        </button>
        <button className={itemClass()} onClick={() => run(onDescribe)} type="button">
          Edit description
        </button>
        <button className={itemClass()} onClick={() => run(onMove)} type="button">
          Move to folder
        </button>
        <button
          className={itemClass()}
          data-testid={`edit-tags-action-${video.id}`}
          onClick={() => run(onEditTags)}
          type="button"
        >
          Edit tags
        </button>
        <button className={itemClass()} onClick={() => run(onDelete)} type="button">
          Delete
        </button>
        {video.status === "failed" ? (
          <button className={itemClass()} onClick={() => run(onRetry)} type="button">
            Retry
          </button>
        ) : null}
      </div>
    </details>
  );
}

function itemClass(): string {
  return "block w-full px-3 py-2 text-left text-sm text-[var(--vm-ink-muted)] hover:bg-[var(--vm-accent-low)] hover:text-[var(--vm-accent-ink)]";
}
