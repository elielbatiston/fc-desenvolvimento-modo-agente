import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { VideoSummaryContent } from "@/lib/videos-api";
import { VideoSummary } from "./video-summary";

describe("VideoSummary", () => {
  it("renders_overview_and_key_topics_when_summary_present", () => {
    const summary: VideoSummaryContent = {
      status: "ready",
      stage: null,
      overview: "An overview about the lecture.",
      keyTopics: ["Topic A", "Topic B", "Topic C"],
      failureReason: null,
    };

    const markup = renderToStaticMarkup(<VideoSummary summary={summary} />);

    expect(markup).toContain("Overview");
    expect(markup).toContain("An overview about the lecture.");
    expect(markup).toContain("Key topics");
    expect(markup).toContain("Topic A");
    expect(markup).toContain("Topic B");
    expect(markup).toContain("Topic C");
    expect(markup).toContain("<ul");
    expect(markup).not.toContain("Summary could not be generated");
  });

  it("renders_failure_callout_when_summarize_stage_failed_permanently", () => {
    const summary: VideoSummaryContent = {
      status: "failed",
      stage: "summarize",
      overview: null,
      keyTopics: [],
      failureReason: "Summary generation failed",
    };

    const markup = renderToStaticMarkup(<VideoSummary summary={summary} />);

    expect(markup).toContain("Summary could not be generated");
    expect(markup).toContain('data-testid="summary-failure"');
    expect(markup).not.toContain(">Overview<");
    expect(markup).not.toContain(">Key topics<");
  });

  it("renders_nothing_while_summarize_stage_still_in_progress", () => {
    const summary: VideoSummaryContent = {
      status: "summarizing",
      stage: "summarize",
      overview: null,
      keyTopics: [],
      failureReason: null,
    };

    const markup = renderToStaticMarkup(<VideoSummary summary={summary} />);

    expect(markup).toBe("");
  });

  it("tolerates_empty_key_topics_array_without_breaking", () => {
    const summary: VideoSummaryContent = {
      status: "ready",
      stage: null,
      overview: "Overview text only.",
      keyTopics: [],
      failureReason: null,
    };

    const markup = renderToStaticMarkup(<VideoSummary summary={summary} />);

    expect(markup).toContain("Overview");
    expect(markup).toContain("Overview text only.");
    expect(markup).toContain("Key topics");
    // No list when empty
    expect(markup).not.toContain("<ul");
  });
});
