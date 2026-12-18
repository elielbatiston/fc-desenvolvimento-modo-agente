import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TranscriptionContextProvider } from "@/lib/transcription-context";
import type { VideoTranscriptionSegment } from "@/lib/videos-api";
import { TranscriptionPanel } from "./transcription-panel";

const segments: VideoTranscriptionSegment[] = [
  { index: 0, startSeconds: 0, endSeconds: 4.5, text: "Hello and welcome." },
  { index: 1, startSeconds: 4.5, endSeconds: 9.0, text: "Today we explore the topic." },
  { index: 2, startSeconds: 9.0, endSeconds: 14.0, text: "Let's begin." },
];

describe("TranscriptionPanel", () => {
  it("renders_every_segment_with_mm_ss_timestamp_for_ready_video", () => {
    const markup = render({ status: "ready", stage: null });

    expect(markup).toContain("Hello and welcome.");
    expect(markup).toContain("Today we explore the topic.");
    expect(markup).toContain("Let&#x27;s begin.");
    expect(markup).toContain("00:00");
    expect(markup).toContain("00:04");
    expect(markup).toContain("00:09");
  });

  it("renders_processing_placeholder_when_status_is_not_ready", () => {
    const markup = render({ status: "transcribing", stage: "transcribe" });

    expect(markup).toContain("Transcription will appear here when processing completes");
    expect(markup).toContain("Transcribing");
    expect(markup).not.toContain("Hello and welcome.");
  });

  it("renders_detected_language_label_in_uppercase", () => {
    const markup = render({ status: "ready", stage: null, detectedLanguage: "en" });
    expect(markup).toContain("data-testid=\"language-label\"");
    expect(markup).toContain(">EN<");
  });

  it("renders_no_transcription_message_when_ready_with_no_segments", () => {
    const markup = renderToStaticMarkup(
      <TranscriptionContextProvider detectedLanguage={null} onSeek={() => undefined} segments={[]}>
        <TranscriptionPanel stage={null} status="ready" />
      </TranscriptionContextProvider>,
    );
    expect(markup).toContain("No transcription available for this video");
  });

  it("renders_mark_highlight_inside_matched_segment_text_when_query_is_active", () => {
    const markup = render({ status: "ready", stage: null, initialQuery: "the" });
    // Two segments contain "the": #1 ("Today we explore the topic.")
    // Note "Hello" segment has no "the" so segment #0 is not marked.
    expect(markup).toContain("<mark");
    expect(markup).toContain('data-testid="transcription-segment-mark"');
    // The mark wraps the substring with case preserved as it appears in the
    // segment text — segment 1 has lowercase "the".
    expect(markup).toMatch(/Today we explore <mark[^>]*>the<\/mark> topic\./);
  });

  it("applies_active_match_marker_to_segment_row_pointed_to_by_active_match_index", () => {
    const markup = render({ status: "ready", stage: null, initialQuery: "the" });
    // First match defaults to active.
    expect(markup).toContain('data-active-match="true"');
  });

  it("renders_no_match_message_when_query_present_and_matches_empty", () => {
    const markup = render({ status: "ready", stage: null, initialQuery: "xylophone" });
    expect(markup).toContain("No matches for &#x27;xylophone&#x27;");
    // Every segment is still rendered.
    expect(markup).toContain("Hello and welcome.");
    expect(markup).toContain("Today we explore the topic.");
  });

  it("does_not_render_no_match_message_when_query_is_empty", () => {
    const markup = render({ status: "ready", stage: null });
    expect(markup).not.toContain('data-testid="transcription-no-match"');
  });
});

function render(input: {
  status: string;
  stage: string | null;
  detectedLanguage?: string | null;
  initialQuery?: string;
}): string {
  return renderToStaticMarkup(
    <TranscriptionContextProvider
      detectedLanguage={input.detectedLanguage ?? null}
      initialQuery={input.initialQuery}
      onSeek={() => undefined}
      segments={segments}
    >
      <TranscriptionPanel stage={input.stage} status={input.status} />
    </TranscriptionContextProvider>,
  );
}
