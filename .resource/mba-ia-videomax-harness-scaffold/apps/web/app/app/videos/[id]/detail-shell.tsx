"use client";

import { useRef } from "react";
import { TranscriptionContextProvider } from "@/lib/transcription-context";
import type { VideoSummary, VideoSummaryContent, VideoTranscription } from "@/lib/videos-api";
import { DetailHeader } from "@/components/video/detail-header";
import { SummarySlot } from "@/components/video/summary-slot";
import { TranscriptionPanel } from "@/components/video/transcription-panel";
import { TranscriptionSearch } from "@/components/video/transcription-search";
import { VideoPlayer, type VideoPlayerHandle } from "@/components/video/video-player";
import { VideoSummary as VideoSummaryView } from "@/components/video/video-summary";

type DetailShellProps = {
  video: VideoSummary;
  transcription: VideoTranscription;
  summary: VideoSummaryContent | null;
  testInitialSeek: number | null;
};

export function DetailShell({
  video,
  transcription,
  summary,
  testInitialSeek,
}: DetailShellProps) {
  const playerRef = useRef<VideoPlayerHandle | null>(null);
  const streamUrl = `/media/videos/${video.id}`;

  function onSeek(seconds: number): void {
    playerRef.current?.seekTo(seconds);
  }

  return (
    <TranscriptionContextProvider
      detectedLanguage={transcription.detectedLanguage}
      onSeek={onSeek}
      segments={transcription.segments}
    >
      <DetailHeader video={video} />
      <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[3fr_2fr] lg:items-start">
        <div className="flex flex-col gap-4">
          <VideoPlayer
            poster={video.thumbnailUrl}
            ref={playerRef}
            src={streamUrl}
            testInitialSeek={testInitialSeek}
          />
          <SummarySlot>
            {summary !== null ? <VideoSummaryView summary={summary} /> : null}
          </SummarySlot>
        </div>
        <div className="flex flex-col gap-3">
          <TranscriptionSearch status={transcription.status} />
          <TranscriptionPanel stage={transcription.stage} status={transcription.status} />
        </div>
      </div>
    </TranscriptionContextProvider>
  );
}
