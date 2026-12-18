"use client";

import { VideoStatusBadge } from "@/components/video/video-status-badge";
import { videoDetailHref } from "@/lib/routes";
import { formatBytes } from "@/lib/upload-queue";
import type { VideoSummary } from "@/lib/videos-api";
import { VideoCardMenu } from "./video-card-menu";
import { VideoCardTags } from "./video-card-tags";
import { formatDate, formatDuration } from "./video-card";
import { VideoThumbnail } from "./video-thumbnail";

type VideoRowProps = {
  video: VideoSummary;
  onRename: (video: VideoSummary) => void;
  onDescribe: (video: VideoSummary) => void;
  onMove: (video: VideoSummary) => void;
  onDelete: (video: VideoSummary) => void;
  onRetry: (video: VideoSummary) => void;
  onEditTags: (video: VideoSummary) => void;
};

export function VideoRow({
  video,
  onRename,
  onDescribe,
  onMove,
  onDelete,
  onRetry,
  onEditTags,
}: VideoRowProps) {
  return (
    <article
      className="grid items-center gap-3 border-b border-[var(--vm-line)] px-4 py-3 last:border-b-0 md:grid-cols-[92px_1fr_92px_104px_104px_120px_44px]"
      data-testid={`video-row-${video.id}`}
      data-video-id={video.id}
    >
      <a aria-label={`Open ${video.title}`} className="aspect-video overflow-hidden rounded-md border border-[var(--vm-line)]" href={videoDetailHref(video.id)}>
        <VideoThumbnail video={video} />
      </a>
      <div className="min-w-0">
        <a className="truncate text-sm font-semibold text-[var(--vm-ink)] hover:text-[var(--vm-accent)]" href={videoDetailHref(video.id)}>
          {video.title}
        </a>
        <p className="mt-1 truncate text-xs text-[var(--vm-ink-muted)]">{video.description || video.originalFilename}</p>
        <VideoCardTags tags={video.tags} />
      </div>
      <span className="font-mono text-xs text-[var(--vm-ink-muted)]">{formatDuration(video.durationSeconds)}</span>
      <span className="font-mono text-xs text-[var(--vm-ink-muted)]">{formatBytes(video.fileSizeBytes)}</span>
      <span className="font-mono text-xs text-[var(--vm-ink-muted)]">{formatDate(video.uploadedAt)}</span>
      <VideoStatusBadge status={video.status} />
      <VideoCardMenu
        onDelete={onDelete}
        onDescribe={onDescribe}
        onEditTags={onEditTags}
        onMove={onMove}
        onRename={onRename}
        onRetry={onRetry}
        video={video}
      />
    </article>
  );
}
