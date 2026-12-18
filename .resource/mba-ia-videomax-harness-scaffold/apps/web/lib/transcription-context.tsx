"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { VideoTranscriptionSegment } from "./videos-api";

// One entry per matching segment, not per occurrence: a segment with the
// query substring counts as one match no matter how many times it appears.
export type TranscriptionMatch = {
  segmentIndex: number;
  startSeconds: number;
  segmentText: string;
  occurrenceCount: number;
};

export type TranscriptionContextValue = {
  segments: VideoTranscriptionSegment[];
  currentSegmentIndex: number | null;
  detectedLanguage: string | null;
  seekTo: (seconds: number) => void;
  registerScrollSuspended: (suspended: boolean) => void;
  scrollSuspended: boolean;
  reportTime: (seconds: number) => void;
  query: string;
  matches: TranscriptionMatch[];
  activeMatchIndex: number | null;
  setQuery: (value: string) => void;
  goToNextMatch: () => void;
  goToPrevMatch: () => void;
  clearSearch: () => void;
  setActiveMatchBySegmentIndex: (segmentIndex: number) => void;
};

const TranscriptionContext = createContext<TranscriptionContextValue | null>(null);

type ProviderProps = {
  segments: VideoTranscriptionSegment[];
  detectedLanguage: string | null;
  onSeek: (seconds: number) => void;
  children: ReactNode;
  initialQuery?: string;
};

export function TranscriptionContextProvider({
  segments,
  detectedLanguage,
  onSeek,
  children,
  initialQuery,
}: ProviderProps) {
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState<number | null>(null);
  const [scrollSuspended, setScrollSuspended] = useState(false);
  const [query, setQueryState] = useState<string>(initialQuery ?? "");
  // Raw preferred index — clamped against the live `matches` list during the
  // render to derive the effective `activeMatchIndex`. Storing the raw value
  // avoids a setState-in-effect cascade when the match list changes.
  const [preferredMatchIndex, setPreferredMatchIndex] = useState<number | null>(null);
  const lastReportedRef = useRef<number>(-1);

  const reportTime = useCallback(
    (seconds: number) => {
      if (lastReportedRef.current === seconds) return;
      lastReportedRef.current = seconds;
      const next = findSegmentIndex(segments, seconds);
      setCurrentSegmentIndex((prev) => (prev === next ? prev : next));
    },
    [segments],
  );

  const seekTo = useCallback(
    (seconds: number) => {
      onSeek(seconds);
    },
    [onSeek],
  );

  const registerScrollSuspended = useCallback((suspended: boolean) => {
    setScrollSuspended(suspended);
  }, []);

  const matches = useMemo<TranscriptionMatch[]>(
    () => computeMatches(segments, query),
    [segments, query],
  );

  // Derive the effective active match index from the raw preferred index by
  // clamping against the current matches. When matches is empty, the active
  // index is null; when the preferred index is out-of-range, the first match
  // becomes active.
  const activeMatchIndex = useMemo<number | null>(() => {
    if (matches.length === 0) return null;
    if (preferredMatchIndex === null) return 0;
    if (preferredMatchIndex < 0 || preferredMatchIndex >= matches.length) return 0;
    return preferredMatchIndex;
  }, [matches, preferredMatchIndex]);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
  }, []);

  const clearSearch = useCallback(() => {
    setQueryState("");
    setPreferredMatchIndex(null);
  }, []);

  const goToNextMatch = useCallback(() => {
    if (matches.length === 0) return;
    setPreferredMatchIndex((prev) => {
      // When `prev` is null, the derived active match is already 0 — so
      // "next" must move past 0 to 1. Treat null the same as 0 here.
      const base = prev === null ? 0 : Math.min(Math.max(prev, 0), matches.length - 1);
      const next = (base + 1) % matches.length;
      const target = matches[next];
      if (target) {
        onSeek(target.startSeconds);
        setScrollSuspended(false);
      }
      return next;
    });
  }, [matches, onSeek]);

  const goToPrevMatch = useCallback(() => {
    if (matches.length === 0) return;
    setPreferredMatchIndex((prev) => {
      // When `prev` is null, the derived active match is already 0 — so
      // "previous" must wrap to the last match.
      const base = prev === null ? 0 : Math.min(Math.max(prev, 0), matches.length - 1);
      const next = (base - 1 + matches.length) % matches.length;
      const target = matches[next];
      if (target) {
        onSeek(target.startSeconds);
        setScrollSuspended(false);
      }
      return next;
    });
  }, [matches, onSeek]);

  const setActiveMatchBySegmentIndex = useCallback(
    (segmentIndex: number) => {
      const idx = matches.findIndex((m) => m.segmentIndex === segmentIndex);
      if (idx < 0) return;
      const target = matches[idx];
      if (!target) return;
      onSeek(target.startSeconds);
      setScrollSuspended(false);
      setPreferredMatchIndex(idx);
    },
    [matches, onSeek],
  );

  const value: TranscriptionContextValue = {
    segments,
    currentSegmentIndex,
    detectedLanguage,
    seekTo,
    registerScrollSuspended,
    scrollSuspended,
    reportTime,
    query,
    matches,
    activeMatchIndex,
    setQuery,
    goToNextMatch,
    goToPrevMatch,
    clearSearch,
    setActiveMatchBySegmentIndex,
  };

  return <TranscriptionContext.Provider value={value}>{children}</TranscriptionContext.Provider>;
}

export function useTranscriptionContext(): TranscriptionContextValue {
  const ctx = useContext(TranscriptionContext);
  if (!ctx) {
    throw new Error(
      "useTranscriptionContext used outside <TranscriptionContextProvider>. Expected a provider higher in the tree.",
    );
  }
  return ctx;
}

function findSegmentIndex(
  segments: VideoTranscriptionSegment[],
  seconds: number,
): number | null {
  if (segments.length === 0) return null;
  let lo = 0;
  let hi = segments.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const seg = segments[mid];
    if (!seg) return null;
    if (seconds < seg.startSeconds) {
      hi = mid - 1;
      continue;
    }
    if (seconds >= seg.endSeconds) {
      lo = mid + 1;
      continue;
    }
    return mid;
  }
  return null;
}

export function computeMatches(
  segments: VideoTranscriptionSegment[],
  query: string,
): TranscriptionMatch[] {
  const trimmed = query;
  if (trimmed.length === 0) return [];
  const needle = trimmed.toLowerCase();
  const result: TranscriptionMatch[] = [];
  for (const segment of segments) {
    const haystack = segment.text.toLowerCase();
    if (!haystack.includes(needle)) continue;
    result.push({
      segmentIndex: segment.index,
      startSeconds: segment.startSeconds,
      segmentText: segment.text,
      occurrenceCount: countOccurrences(haystack, needle),
    });
  }
  return result;
}

function countOccurrences(haystack: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let from = 0;
  while (true) {
    const at = haystack.indexOf(needle, from);
    if (at < 0) break;
    count += 1;
    from = at + needle.length;
  }
  return count;
}
