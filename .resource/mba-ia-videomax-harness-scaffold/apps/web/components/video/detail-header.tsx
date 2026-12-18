"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeleteVideoDialog } from "@/components/library/delete-video-dialog";
import { EditDescriptionDialog } from "@/components/library/edit-description-dialog";
import { RenameVideoDialog } from "@/components/library/rename-video-dialog";
import type { VideoSummary } from "@/lib/videos-api";
import { retryVideo } from "@/lib/videos-api";

type DetailHeaderProps = {
  video: VideoSummary;
};

export function DetailHeader({ video: initial }: DetailHeaderProps) {
  const router = useRouter();
  const [video, setVideo] = useState(initial);
  const [renameOpen, setRenameOpen] = useState(false);
  const [describeOpen, setDescribeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState("");

  function onRenamed(_id: string, title: string): void {
    setVideo((current) => ({ ...current, title }));
  }

  function onDescribed(_id: string, description: string): void {
    setVideo((current) => ({ ...current, description }));
  }

  function onDeleted(): void {
    router.push("/app");
  }

  function retry(): void {
    retryVideo(video.id)
      .then((updated) =>
        setVideo((current) => ({
          ...current,
          status: updated.status,
          failureReason: null,
        })),
      )
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : "Retry failed."),
      );
  }

  return (
    <header className="grid gap-3 border-b border-[var(--vm-line)] bg-[var(--vm-surface)] px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="text-left text-xl font-semibold text-[var(--vm-ink)] hover:underline"
          data-testid="detail-title"
          onClick={() => setRenameOpen(true)}
          type="button"
        >
          {video.title}
        </button>
        <span
          className="rounded border border-[var(--vm-line)] bg-[var(--vm-sunken)] px-2 py-1 font-mono text-[10px] uppercase text-[var(--vm-ink-muted)]"
          data-testid="detail-status"
        >
          {video.status}
        </span>
        <div className="flex-1" />
        <button
          className="h-9 rounded-md border border-[var(--vm-line)] px-3 text-sm"
          onClick={() => setDescribeOpen(true)}
          type="button"
        >
          Edit description
        </button>
        {video.status === "failed" ? (
          <button
            className="h-9 rounded-md border border-[var(--vm-accent-strong)] bg-[var(--vm-accent)] px-3 text-sm font-semibold text-[var(--vm-accent-contrast)]"
            data-testid="retry-button"
            onClick={retry}
            type="button"
          >
            Retry
          </button>
        ) : null}
        <button
          className="h-9 rounded-md border border-[var(--vm-line)] px-3 text-sm text-[var(--vm-error)]"
          onClick={() => setDeleteOpen(true)}
          type="button"
        >
          Delete
        </button>
      </div>
      {video.description ? (
        <p className="max-w-3xl text-sm text-[var(--vm-ink-muted)]">{video.description}</p>
      ) : null}
      <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--vm-ink-faint)]">
        <span data-slot="folder">No folder</span>
        <span data-slot="tags">No tags</span>
      </div>
      {error ? <p className="text-sm text-[var(--vm-error)]">{error}</p> : null}
      {renameOpen ? (
        <RenameVideoDialog onClose={() => setRenameOpen(false)} onRenamed={onRenamed} video={video} />
      ) : null}
      {describeOpen ? (
        <EditDescriptionDialog onClose={() => setDescribeOpen(false)} onUpdated={onDescribed} video={video} />
      ) : null}
      {deleteOpen ? (
        <DeleteVideoDialog
          onClose={() => setDeleteOpen(false)}
          onDeleted={onDeleted}
          video={video}
        />
      ) : null}
    </header>
  );
}
