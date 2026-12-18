"use client";

import { useState } from "react";
import { UploadPanel } from "@/components/upload/upload-panel";
import { VideoList } from "@/components/video/video-list";
import type { VideoSummary } from "@/lib/videos-api";

type UploadClientProps = {
  initialVideos: VideoSummary[];
};

export function UploadClient({ initialVideos }: UploadClientProps) {
  const [videos, setVideos] = useState(initialVideos);

  return (
    <>
      <UploadPanel onUploaded={(video) => setVideos((current) => [video, ...current])} />
      <VideoList videos={videos} />
    </>
  );
}
