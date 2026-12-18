"use client";

import type { VideoSummary } from "@/lib/videos-api";
import { formatBytes } from "@/lib/upload-queue";
import { VideoThumbnail } from "@/components/library/video-thumbnail";
import { VideoStatusBadge } from "@/components/video/video-status-badge";

type VideoListProps = {
  videos: VideoSummary[];
};

export function VideoList({ videos }: VideoListProps) {
  if (videos.length === 0) {
    return (
      <section className="border-t border-[var(--vm-line)] px-5 py-8 sm:px-6">
        <p className="text-sm text-[var(--vm-ink-muted)]">No uploads yet</p>
      </section>
    );
  }

  return (
    <section className="grid gap-3 border-t border-[var(--vm-line)] p-5 sm:p-6">
      {videos.map((video) => (
        <article
          className="grid gap-3 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] p-3 shadow-[var(--vm-shadow-sm)] sm:grid-cols-[96px_1fr_auto]"
          key={video.id}
        >
          <div className="flex aspect-video items-center justify-center overflow-hidden rounded-md border border-[var(--vm-line)] bg-[var(--vm-sunken)]">
            <VideoThumbnail video={video} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--vm-ink)]">{video.title}</h2>
            <p className="mt-1 truncate font-mono text-[11px] text-[var(--vm-ink-faint)]">
              {video.originalFilename}
            </p>
            <p className="mt-2 font-mono text-[11px] uppercase text-[var(--vm-ink-muted)]">
              {formatBytes(video.fileSizeBytes)} · {video.containerFormat.toUpperCase()} ·{" "}
              {video.durationSeconds === null ? "duration pending" : `${Math.round(video.durationSeconds)}s`}
            </p>
          </div>
          <div className="flex items-start sm:justify-end">
            <VideoStatusBadge status={video.status} />
          </div>
        </article>
      ))}
    </section>
  );
}
