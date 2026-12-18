"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranscriptionContext } from "@/lib/transcription-context";
import { VideoPlayerControls } from "./video-player-controls";

export const KEYBOARD_SEEK_DELTA_SECONDS = 5;

export type VideoPlayerHandle = {
  seekTo(seconds: number): void;
  play(): Promise<void>;
  pause(): void;
};

type VideoPlayerProps = {
  src: string;
  poster?: string | null;
  testInitialSeek?: number | null;
};

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(function VideoPlayer(
  { src, poster, testInitialSeek = null },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const ctx = useTranscriptionContext();

  const reportTime = ctx.reportTime;
  const registerScrollSuspended = ctx.registerScrollSuspended;
  const wasPausedRef = useRef(true);

  useImperativeHandle(
    ref,
    () => ({
      seekTo(seconds: number): void {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = seconds;
        if (video.paused) void video.play().catch(() => undefined);
      },
      play(): Promise<void> {
        const video = videoRef.current;
        if (!video) return Promise.resolve();
        return video.play().catch(() => undefined);
      },
      pause(): void {
        videoRef.current?.pause();
      },
    }),
    [],
  );

  // ?test_seek=<seconds> drives the player to a deterministic time without
  // waiting for playback — used only by contract tests.
  useEffect(() => {
    if (testInitialSeek === null) return;
    const video = videoRef.current;
    if (!video) return;
    const apply = (): void => {
      video.currentTime = testInitialSeek;
      setCurrentTime(testInitialSeek);
      reportTime(testInitialSeek);
    };
    if (video.readyState >= 1) {
      apply();
      return;
    }
    video.addEventListener("loadedmetadata", apply, { once: true });
    return () => video.removeEventListener("loadedmetadata", apply);
  }, [testInitialSeek, reportTime]);

  const onTimeUpdate = useCallback((): void => {
    const video = videoRef.current;
    if (!video) return;
    const now = video.currentTime;
    setCurrentTime(now);
    reportTime(now);
  }, [reportTime]);

  function togglePlay(): void {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  }

  function toggleMute(): void {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function onSeek(seconds: number): void {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seconds;
    setCurrentTime(seconds);
    reportTime(seconds);
  }

  function onPlaybackRate(rate: number): void {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }

  function requestFullscreen(): void {
    const node = containerRef.current;
    if (!node) return;
    if (typeof node.requestFullscreen === "function") {
      void node.requestFullscreen().catch(() => undefined);
    }
    node.dispatchEvent(new CustomEvent("videomax-fullscreen", { bubbles: true }));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const container = containerRef.current;
    if (!container) return;
    if (typeof document !== "undefined" && document.activeElement && !container.contains(document.activeElement)) {
      return;
    }
    if (event.key === " " || event.code === "Space") {
      event.preventDefault();
      togglePlay();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const video = videoRef.current;
      if (!video) return;
      const next = Math.min(video.duration || Number.POSITIVE_INFINITY, video.currentTime + KEYBOARD_SEEK_DELTA_SECONDS);
      onSeek(next);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      const video = videoRef.current;
      if (!video) return;
      const next = Math.max(0, video.currentTime - KEYBOARD_SEEK_DELTA_SECONDS);
      onSeek(next);
    }
  }

  return (
    <div
      className="flex flex-col self-start overflow-hidden rounded-lg border border-[var(--vm-line)] bg-black focus:outline-none focus:ring-2 focus:ring-[var(--vm-accent)]"
      data-testid="video-player"
      data-current-time={currentTime}
      onKeyDown={onKeyDown}
      ref={containerRef}
      tabIndex={0}
    >
      <div className="flex items-center justify-center bg-black">
        <video
          className="block max-h-[70vh] max-w-full bg-black"
          controls={false}
          data-testid="video-player-element"
          muted={muted}
          onClick={togglePlay}
          onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
          onPause={() => {
            setPaused(true);
            wasPausedRef.current = true;
          }}
          onPlay={() => {
            setPaused(false);
            if (wasPausedRef.current) {
              registerScrollSuspended(false);
            }
            wasPausedRef.current = false;
          }}
          onTimeUpdate={onTimeUpdate}
          playsInline
          poster={poster ?? undefined}
          preload="metadata"
          ref={videoRef}
          src={src}
        />
      </div>
      <VideoPlayerControls
        currentTime={currentTime}
        duration={duration}
        muted={muted}
        onFullscreen={requestFullscreen}
        onPlaybackRate={onPlaybackRate}
        onSeek={onSeek}
        onToggleMute={toggleMute}
        onTogglePlay={togglePlay}
        paused={paused}
        playbackRate={playbackRate}
      />
    </div>
  );
});
