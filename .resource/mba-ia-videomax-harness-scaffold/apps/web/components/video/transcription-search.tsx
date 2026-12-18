"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranscriptionContext } from "@/lib/transcription-context";

export const SEARCH_DEBOUNCE_MS = 150;

type TranscriptionSearchProps = {
  status: string;
};

/**
 * Search input + match counter + previous/next chevron buttons rendered above
 * the transcription panel for any `ready` video. The component owns the input
 * value and the debounce timer; it commits the debounced value into the
 * shared <TranscriptionContext> via setQuery so the panel and player react
 * through a single source of truth.
 */
export function TranscriptionSearch({ status }: TranscriptionSearchProps) {
  const { query, matches, activeMatchIndex, setQuery, goToNextMatch, goToPrevMatch, clearSearch } =
    useTranscriptionContext();
  const [inputValue, setInputValue] = useState<string>("");
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    if (inputValue === query) return;
    debounceRef.current = window.setTimeout(() => {
      setQuery(inputValue);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [inputValue, query, setQuery]);

  if (status !== "ready") return null;

  const counterShouldRender = query.length > 0;
  const counterText = counterShouldRender
    ? `${matches.length === 0 ? 0 : (activeMatchIndex ?? 0) + 1} of ${matches.length}`
    : "";

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) {
        goToPrevMatch();
      } else {
        goToNextMatch();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setInputValue("");
      clearSearch();
    }
  }

  function onChange(value: string): void {
    setInputValue(value);
    if (value.length === 0) {
      clearSearch();
    }
  }

  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] px-3 py-2"
      data-testid="transcription-search"
    >
      <span aria-hidden="true" className="text-[var(--vm-ink-muted)]">
        <SearchIcon />
      </span>
      <input
        aria-label="Search transcript"
        className="flex-1 bg-transparent text-sm text-[var(--vm-ink)] placeholder:text-[var(--vm-ink-muted)] focus:outline-none"
        data-testid="transcription-search-input"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Search transcript…"
        type="search"
        value={inputValue}
      />
      {counterShouldRender ? (
        <>
          <span
            className="font-mono text-xs text-[var(--vm-ink-muted)]"
            data-testid="transcription-search-counter"
          >
            {counterText}
          </span>
          <button
            aria-label="Previous match"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--vm-line)] text-[var(--vm-ink-muted)] transition hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)] disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="transcription-search-prev"
            disabled={matches.length === 0}
            onClick={goToPrevMatch}
            type="button"
          >
            <ChevronIcon direction="up" />
          </button>
          <button
            aria-label="Next match"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--vm-line)] text-[var(--vm-ink-muted)] transition hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)] disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="transcription-search-next"
            disabled={matches.length === 0}
            onClick={goToNextMatch}
            type="button"
          >
            <ChevronIcon direction="down" />
          </button>
        </>
      ) : null}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="16"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="16"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: "up" | "down" }) {
  const rotate = direction === "up" ? "rotate(180 12 12)" : undefined;
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="14"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="14"
    >
      <path d="m6 9 6 6 6-6" transform={rotate} />
    </svg>
  );
}
