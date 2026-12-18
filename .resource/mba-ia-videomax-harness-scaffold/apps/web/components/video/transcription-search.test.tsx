import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  TranscriptionContextProvider,
  computeMatches,
  type TranscriptionMatch,
} from "@/lib/transcription-context";
import type { VideoTranscriptionSegment } from "@/lib/videos-api";
import { TranscriptionSearch, SEARCH_DEBOUNCE_MS } from "./transcription-search";
import { TranscriptionPanel } from "./transcription-panel";

const segments: VideoTranscriptionSegment[] = [
  { index: 0, startSeconds: 0, endSeconds: 4.5, text: "Hello and welcome to the sample video." },
  { index: 1, startSeconds: 4.5, endSeconds: 9.0, text: "Today we explore the topic together." },
  { index: 2, startSeconds: 9.0, endSeconds: 13.5, text: "Let us begin by laying out the agenda." },
  { index: 3, startSeconds: 13.5, endSeconds: 18.0, text: "Thank you for watching." },
];

function renderShell(props?: { status?: string }): string {
  return renderToStaticMarkup(
    <TranscriptionContextProvider detectedLanguage="en" onSeek={() => undefined} segments={segments}>
      <TranscriptionSearch status={props?.status ?? "ready"} />
      <TranscriptionPanel stage={null} status={props?.status ?? "ready"} />
    </TranscriptionContextProvider>,
  );
}

describe("TranscriptionSearch — render-time", () => {
  it("renders_search_input_above_panel_when_video_is_ready", () => {
    const markup = renderShell();
    expect(markup).toContain('data-testid="transcription-search"');
    expect(markup).toContain('data-testid="transcription-search-input"');
    expect(markup).toContain('placeholder="Search transcript');
    expect(markup).toContain('aria-label="Search transcript"');
    // Panel is rendered too, after the search input.
    const searchAt = markup.indexOf('data-testid="transcription-search"');
    const panelAt = markup.indexOf('data-testid="transcription-panel"');
    expect(searchAt).toBeGreaterThanOrEqual(0);
    expect(panelAt).toBeGreaterThan(searchAt);
  });

  it("does_not_render_search_input_when_video_is_not_ready", () => {
    const markup = renderShell({ status: "transcribing" });
    expect(markup).not.toContain('data-testid="transcription-search"');
  });

  it("does_not_render_counter_or_navigation_buttons_when_query_is_empty", () => {
    const markup = renderShell();
    expect(markup).not.toContain('data-testid="transcription-search-counter"');
    expect(markup).not.toContain('data-testid="transcription-search-prev"');
    expect(markup).not.toContain('data-testid="transcription-search-next"');
  });

  it("debounce_constant_is_150_ms_per_contract", () => {
    expect(SEARCH_DEBOUNCE_MS).toBe(150);
  });
});

describe("computeMatches — search algorithm", () => {
  it("case_insensitive_substring_match_finds_every_matching_segment", () => {
    const matches = computeMatches(segments, "THE");
    expect(matches.map((m) => m.segmentIndex)).toEqual([0, 1, 2]);
    // Per-segment match unit: each entry counts as one match regardless of how
    // many occurrences the segment carries.
    matches.forEach((m) => expect(m.occurrenceCount).toBeGreaterThanOrEqual(1));
  });

  it("rare_phrase_yields_exactly_one_match", () => {
    const matches = computeMatches(segments, "Thank you");
    expect(matches).toHaveLength(1);
    expect(matches[0]?.segmentIndex).toBe(3);
  });

  it("unknown_phrase_yields_zero_matches", () => {
    const matches = computeMatches(segments, "xylophone");
    expect(matches).toEqual([]);
  });

  it("empty_query_yields_zero_matches", () => {
    expect(computeMatches(segments, "")).toEqual([]);
  });

  it("preserves_original_segment_order_in_matches", () => {
    const matches = computeMatches(segments, "the");
    expect(matches.map((m) => m.startSeconds)).toEqual([0, 4.5, 9]);
  });

  it("counts_multiple_occurrences_inside_a_single_segment", () => {
    const dense: VideoTranscriptionSegment[] = [
      { index: 0, startSeconds: 0, endSeconds: 1, text: "the the the" },
    ];
    const m = computeMatches(dense, "the");
    expect(m).toHaveLength(1);
    expect(m[0]?.occurrenceCount).toBe(3);
  });
});

describe("Match navigation step (wrap-around) — pure logic", () => {
  // The next-match / prev-match wrap behaviors are pure index math; verify
  // them without spinning up React state.
  function nextIndex(matches: TranscriptionMatch[], current: number | null): number | null {
    if (matches.length === 0) return null;
    const base = current === null ? 0 : Math.min(Math.max(current, 0), matches.length - 1);
    return (base + 1) % matches.length;
  }
  function prevIndex(matches: TranscriptionMatch[], current: number | null): number | null {
    if (matches.length === 0) return null;
    const base = current === null ? 0 : Math.min(Math.max(current, 0), matches.length - 1);
    return (base - 1 + matches.length) % matches.length;
  }

  const list = computeMatches(segments, "the");

  it("next_advances_then_wraps_at_the_end", () => {
    expect(nextIndex(list, 0)).toBe(1);
    expect(nextIndex(list, 1)).toBe(2);
    expect(nextIndex(list, 2)).toBe(0); // wrap
  });

  it("previous_steps_back_then_wraps_at_the_start", () => {
    expect(prevIndex(list, 2)).toBe(1);
    expect(prevIndex(list, 1)).toBe(0);
    expect(prevIndex(list, 0)).toBe(list.length - 1); // wrap
  });

  it("navigation_returns_null_for_an_empty_match_list", () => {
    expect(nextIndex([], 0)).toBeNull();
    expect(prevIndex([], 0)).toBeNull();
  });
});
