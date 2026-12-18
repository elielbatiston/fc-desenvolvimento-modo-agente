"use client";

import { useState } from "react";
import { formatTimecode } from "@/lib/format";

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

type VideoPlayerControlsProps = {
  paused: boolean;
  muted: boolean;
  playbackRate: number;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (seconds: number) => void;
  onPlaybackRate: (rate: number) => void;
  onFullscreen: () => void;
};

export function VideoPlayerControls({
  paused,
  muted,
  playbackRate,
  currentTime,
  duration,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onPlaybackRate,
  onFullscreen,
}: VideoPlayerControlsProps) {
  const [speedOpen, setSpeedOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-[var(--vm-line)] bg-[var(--vm-panel)] px-4 py-3 text-sm">
      <button
        aria-label={paused ? "Play" : "Pause"}
        className="h-9 w-16 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] font-semibold"
        data-testid="player-toggle"
        onClick={onTogglePlay}
        type="button"
      >
        {paused ? "Play" : "Pause"}
      </button>
      <span className="font-mono text-xs text-[var(--vm-ink-muted)]" data-testid="player-time">
        {formatTimecode(currentTime)} / {formatTimecode(duration)}
      </span>
      <input
        aria-label="Seek"
        className="flex-1 min-w-[120px]"
        data-testid="player-seek"
        max={Math.max(duration, 0)}
        min={0}
        onChange={(event) => onSeek(Number(event.currentTarget.value))}
        step="0.1"
        type="range"
        value={Math.min(currentTime, duration || 0)}
      />
      <button
        aria-label={muted ? "Unmute" : "Mute"}
        className="h-9 w-16 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)]"
        data-testid="player-mute"
        onClick={onToggleMute}
        type="button"
      >
        {muted ? "Unmute" : "Mute"}
      </button>
      <div className="relative">
        <button
          aria-label="Playback speed"
          aria-expanded={speedOpen}
          className="h-9 w-16 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)]"
          data-testid="player-speed"
          onClick={() => setSpeedOpen((open) => !open)}
          type="button"
        >
          {playbackRate}x
        </button>
        {speedOpen ? (
          <ul
            className="absolute right-0 top-full z-10 mt-1 grid w-20 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] p-1 shadow-[var(--vm-shadow-md)]"
            data-testid="player-speed-menu"
            role="menu"
          >
            {PLAYBACK_SPEEDS.map((speed) => (
              <li key={speed}>
                <button
                  aria-checked={speed === playbackRate}
                  className="flex w-full items-center justify-between rounded-sm px-2 py-1 text-left text-xs hover:bg-[var(--vm-sunken)]"
                  data-selected={speed === playbackRate || undefined}
                  data-speed={speed}
                  data-testid={`player-speed-option-${speed}`}
                  onClick={() => {
                    onPlaybackRate(speed);
                    setSpeedOpen(false);
                  }}
                  role="menuitemradio"
                  type="button"
                >
                  <span>{speed}x</span>
                  {speed === playbackRate ? <span aria-hidden>✓</span> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button
        aria-label="Fullscreen"
        className="h-9 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3"
        data-testid="player-fullscreen"
        onClick={onFullscreen}
        type="button"
      >
        Full
      </button>
    </div>
  );
}

