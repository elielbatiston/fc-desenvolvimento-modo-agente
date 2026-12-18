"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { formatTimecode } from "@/lib/format";
import { useTranscriptionContext } from "@/lib/transcription-context";
import { LanguageLabel } from "./language-label";
import { NoMatchMessage } from "./no-match-message";
import { ProcessingPlaceholder } from "./processing-placeholder";

type TranscriptionPanelProps = {
  status: string;
  stage: string | null;
};

export function TranscriptionPanel({ status, stage }: TranscriptionPanelProps) {
  const {
    segments,
    currentSegmentIndex,
    detectedLanguage,
    seekTo,
    registerScrollSuspended,
    scrollSuspended,
    query,
    matches,
    activeMatchIndex,
    setActiveMatchBySegmentIndex,
  } = useTranscriptionContext();
  const listRef = useRef<HTMLOListElement | null>(null);
  const segmentRefs = useRef<(HTMLLIElement | null)[]>([]);
  const programmaticScrollRef = useRef(false);

  const activeSegmentIndex =
    activeMatchIndex !== null && matches[activeMatchIndex] ? matches[activeMatchIndex].segmentIndex : null;
  const matchedSegmentIndices = new Set(matches.map((m) => m.segmentIndex));

  useEffect(() => {
    if (status !== "ready") return;
    // When the active match drives the scroll, prefer it over the playhead.
    const targetIndex = activeSegmentIndex ?? currentSegmentIndex;
    if (targetIndex === null) return;
    if (scrollSuspended) return;
    const node = segmentRefs.current[targetIndex];
    if (!node) return;
    programmaticScrollRef.current = true;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = window.setTimeout(() => {
      programmaticScrollRef.current = false;
    }, 250);
    return () => window.clearTimeout(timer);
  }, [activeSegmentIndex, currentSegmentIndex, status, scrollSuspended]);

  useEffect(() => {
    const node = listRef.current;
    if (!node) return;
    function onUserGesture(): void {
      if (programmaticScrollRef.current) return;
      registerScrollSuspended(true);
    }
    node.addEventListener("wheel", onUserGesture, { passive: true });
    node.addEventListener("touchmove", onUserGesture, { passive: true });
    node.addEventListener("keydown", onUserGesture);
    return () => {
      node.removeEventListener("wheel", onUserGesture);
      node.removeEventListener("touchmove", onUserGesture);
      node.removeEventListener("keydown", onUserGesture);
    };
  }, [registerScrollSuspended]);

  function onSegmentClick(segmentIndex: number, seconds: number): void {
    if (matchedSegmentIndices.has(segmentIndex)) {
      // The click on a highlighted row both seeks and updates the active
      // match — bridge through the context so the counter and prev/next
      // navigation stay coherent with the click.
      setActiveMatchBySegmentIndex(segmentIndex);
      return;
    }
    registerScrollSuspended(false);
    seekTo(seconds);
  }

  return (
    <aside
      aria-label="Transcription"
      className="flex h-full min-h-[400px] flex-col overflow-hidden rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)]"
      data-testid="transcription-panel"
    >
      <div className="flex items-center gap-3 border-b border-[var(--vm-line)] px-4 py-3">
        <h2 className="text-sm font-semibold text-[var(--vm-ink)]" data-testid="transcription-title">
          Transcription
        </h2>
        <LanguageLabel language={detectedLanguage} />
      </div>
      {status !== "ready" ? (
        <ProcessingPlaceholder stage={stage} />
      ) : segments.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-[var(--vm-ink-muted)]" data-testid="transcription-empty">
          No transcription available for this video
        </div>
      ) : (
        <>
          <NoMatchMessage />
          <ol
            className="flex-1 overflow-auto px-2 py-2"
            data-testid="transcription-list"
            ref={listRef}
          >
            {segments.map((segment, index) => {
              const isCurrent = index === currentSegmentIndex;
              const isActiveMatch = index === activeSegmentIndex;
              const className = [
                "px-3 py-2",
                isCurrent ? "rounded-md bg-[var(--vm-accent-low)]" : "",
                isActiveMatch ? "border-l-2 border-[var(--vm-accent)]" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <li
                  aria-current={isCurrent ? "true" : undefined}
                  className={className}
                  data-active-match={isActiveMatch ? "true" : undefined}
                  data-current={isCurrent ? "true" : undefined}
                  data-segment-index={index}
                  data-testid={`transcription-segment-${index}`}
                  key={index}
                  ref={(node) => {
                    segmentRefs.current[index] = node;
                  }}
                >
                  <button
                    className="grid w-full grid-cols-[64px_1fr] gap-3 text-left"
                    data-testid={`transcription-seek-${index}`}
                    onClick={() => onSegmentClick(index, segment.startSeconds)}
                    type="button"
                  >
                    <span className="font-mono text-xs text-[var(--vm-ink-muted)]">
                      {formatTimecode(segment.startSeconds)}
                    </span>
                    <span className="text-sm text-[var(--vm-ink)]">
                      {renderSegmentText(segment.text, query)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </aside>
  );
}

function renderSegmentText(text: string, query: string): ReactNode {
  if (query.length === 0) return text;
  const haystack = text.toLowerCase();
  const needle = query.toLowerCase();
  if (!haystack.includes(needle)) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  let key = 0;
  while (cursor < text.length) {
    const at = haystack.indexOf(needle, cursor);
    if (at < 0) {
      parts.push(text.slice(cursor));
      break;
    }
    if (at > cursor) {
      parts.push(text.slice(cursor, at));
    }
    parts.push(
      <mark
        className="bg-[var(--vm-accent)] text-white"
        data-testid="transcription-segment-mark"
        key={`mark-${key}`}
      >
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    key += 1;
    cursor = at + needle.length;
  }
  return parts;
}

