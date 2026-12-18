"use client";

import { useState } from "react";
import type { VideoSummary } from "@/lib/videos-api";

type VideoThumbnailProps = {
  video: VideoSummary;
};

export function VideoThumbnail({ video }: VideoThumbnailProps) {
  const [failed, setFailed] = useState(!canRenderThumbnail(video.thumbnailUrl));
  if (failed || !canRenderThumbnail(video.thumbnailUrl)) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--vm-sunken)]">
        <span className="animate-pulse font-mono text-[10px] uppercase text-[var(--vm-ink-faint)]">
          {video.thumbnailState === "ready" ? "thumbnail" : "placeholder"}
        </span>
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} src={video.thumbnailUrl} />;
}

function canRenderThumbnail(thumbnailUrl: string | null): thumbnailUrl is string {
  return Boolean(thumbnailUrl);
}
