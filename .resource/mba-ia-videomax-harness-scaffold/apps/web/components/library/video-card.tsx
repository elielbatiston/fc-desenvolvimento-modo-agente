"use client";

import { VideoStatusBadge } from "@/components/video/video-status-badge";
import { videoDetailHref } from "@/lib/routes";
import { formatBytes } from "@/lib/upload-queue";
import type { VideoSummary } from "@/lib/videos-api";
import { VideoCardMenu } from "./video-card-menu";
import { VideoCardTags } from "./video-card-tags";
import { VideoThumbnail } from "./video-thumbnail";

type VideoCardProps = {
  video: VideoSummary;
  onRename: (video: VideoSummary) => void;
  onDescribe: (video: VideoSummary) => void;
  onMove: (video: VideoSummary) => void;
  onDelete: (video: VideoSummary) => void;
  onRetry: (video: VideoSummary) => void;
  onEditTags: (video: VideoSummary) => void;
};

export function VideoCard({
  video,
  onRename,
  onDescribe,
  onMove,
  onDelete,
  onRetry,
  onEditTags,
}: VideoCardProps) {
  return (
    <article
      className="rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] shadow-[var(--vm-shadow-sm)]"
      data-testid={`video-card-${video.id}`}
      data-video-id={video.id}
    >
      <a aria-label={`Open ${video.title}`} className="block" href={videoDetailHref(video.id)}>
        <div className="relative aspect-video overflow-hidden rounded-t-lg border-b border-[var(--vm-line)]">
          <VideoThumbnail video={video} />
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white">
            {formatDuration(video.durationSeconds)}
          </span>
          <span className="absolute left-2 top-2">
            <VideoStatusBadge status={video.status} />
          </span>
        </div>
      </a>
      <div className="grid grid-cols-[1fr_auto] gap-3 p-3">
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-sm font-semibold leading-5 text-[var(--vm-ink)]">{video.title}</h2>
          <p className="mt-2 truncate text-xs text-[var(--vm-ink-muted)]">{video.description || video.originalFilename}</p>
          <p className="mt-2 font-mono text-[11px] uppercase text-[var(--vm-ink-faint)]">
            {formatBytes(video.fileSizeBytes)} · {formatDate(video.uploadedAt)}
          </p>
          <VideoCardTags tags={video.tags} />
        </div>
        <VideoCardMenu
          onDelete={onDelete}
          onDescribe={onDescribe}
          onEditTags={onEditTags}
          onMove={onMove}
          onRename={onRename}
          onRetry={onRetry}
          video={video}
        />
      </div>
    </article>
  );
}

export function formatDuration(durationSeconds: number | null): string {
  if (durationSeconds === null) return "pending";
  const total = Math.round(durationSeconds);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return minutes > 0 ? `${minutes}:${seconds}` : `${total}s`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit" }).format(new Date(value));
}
