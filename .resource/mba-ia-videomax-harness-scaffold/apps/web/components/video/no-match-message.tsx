"use client";

import { useTranscriptionContext } from "@/lib/transcription-context";

// The single quotes in "No matches for '{query}'" are intentional copy.
export function NoMatchMessage() {
  const { query, matches } = useTranscriptionContext();
  if (query.length === 0) return null;
  if (matches.length > 0) return null;
  return (
    <div
      className="px-4 py-3 text-sm text-[var(--vm-ink-muted)]"
      data-testid="transcription-no-match"
    >
      {`No matches for '${query}'`}
    </div>
  );
}
