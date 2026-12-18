import { describe, expect, it } from "vitest";
import { VideoSummary } from "./video-summary.entity";
import { InvalidSummaryError } from "./errors";

describe("VideoSummary", () => {
  it("creates_summary_with_overview_and_topics", () => {
    const summary = VideoSummary.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      overview: "This video discusses X.",
      keyTopics: ["A", "B", "C"],
    });
    expect(summary.overview).toBe("This video discusses X.");
    expect(summary.keyTopics).toEqual(["A", "B", "C"]);
  });

  it("rejects_empty_overview", () => {
    expect(() =>
      VideoSummary.create({
        videoId: "11111111-1111-4111-8111-111111111111",
        overview: "  ",
        keyTopics: ["A"],
      }),
    ).toThrowError(InvalidSummaryError);
  });

  it("preserves_topic_order", () => {
    const summary = VideoSummary.create({
      videoId: "11111111-1111-4111-8111-111111111111",
      overview: "x",
      keyTopics: ["one", "two", "three"],
    });
    expect(summary.keyTopics).toEqual(["one", "two", "three"]);
  });
});
