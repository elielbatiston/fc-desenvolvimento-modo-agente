import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LibraryView } from "./library-view";
import type { VideoSummary } from "@/lib/videos-api";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("LibraryView", () => {
  it("renders_empty_state_with_upload_zone", () => {
    const markup = renderToStaticMarkup(<LibraryView initialVideos={[]} initialViewMode="grid" initialFolders={[]} />);

    expect(markup).toContain("Upload your first video to get started");
    expect(markup).toContain("Drop your video here");
    expect(markup).toContain("role=\"img\"");
  });

  it("renders_grid_view_with_status_badges", () => {
    const markup = renderToStaticMarkup(
      <LibraryView initialVideos={[makeVideo({ status: "ready" }), makeVideo({ id: "video-2", status: "failed" })]} initialViewMode="grid" initialFolders={[]} />,
    );

    expect(markup).toContain("grid");
    expect(markup).toContain("Lecture 05");
    expect(markup).toContain("ready");
    expect(markup).toContain("failed");
  });

  it("renders_list_view_with_status_badges", () => {
    const markup = renderToStaticMarkup(<LibraryView initialVideos={[makeVideo({ status: "summarizing" })]} initialViewMode="list" initialFolders={[]} />);

    expect(markup).toContain("Duration");
    expect(markup).toContain("Lecture 05");
    expect(markup).toContain("summarizing");
  });

  it("renders_tag_filter_pill_row_with_initial_tags", () => {
    const markup = renderToStaticMarkup(
      <LibraryView
        initialTags={[
          { id: "tag-1", name: "lecture", usageCount: 2 },
          { id: "tag-2", name: "rnn", usageCount: 1 },
        ]}
        initialVideos={[]}
        initialViewMode="grid"
      />,
    );

    expect(markup).toContain("data-testid=\"tag-filter-row\"");
    expect(markup).toContain("data-tag-name=\"lecture\"");
    expect(markup).toContain("data-tag-name=\"rnn\"");
  });

  it("renders_video_card_with_inline_tag_pills_and_overflow_when_more_than_three", () => {
    const markup = renderToStaticMarkup(
      <LibraryView
        initialVideos={[
          makeVideo({
            tags: [
              { id: "t1", name: "lecture" },
              { id: "t2", name: "rnn" },
              { id: "t3", name: "attention" },
              { id: "t4", name: "draft" },
              { id: "t5", name: "extra" },
            ],
          }),
        ]}
        initialViewMode="grid"
      />,
    );

    expect(markup).toContain("data-testid=\"tag-pill-overflow\"");
    expect(markup).toContain("+2");
  });

  it("does_not_render_overflow_when_three_or_fewer_tags", () => {
    const markup = renderToStaticMarkup(
      <LibraryView
        initialVideos={[
          makeVideo({
            tags: [
              { id: "t1", name: "lecture" },
              { id: "t2", name: "rnn" },
            ],
          }),
        ]}
        initialViewMode="grid"
      />,
    );

    expect(markup).not.toContain("data-testid=\"tag-pill-overflow\"");
  });

  it("renders_manage_tags_link", () => {
    const markup = renderToStaticMarkup(<LibraryView initialVideos={[]} initialViewMode="grid" />);

    expect(markup).toContain("data-testid=\"manage-tags-link\"");
    expect(markup).toContain("Manage tags");
  });
});

function makeVideo(overrides: Partial<VideoSummary>): VideoSummary {
  return {
    id: "video-1",
    title: "Lecture 05",
    description: "Notes",
    originalFilename: "Lecture 05.mp4",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    status: "validating",
    failureReason: null,
    thumbnailUrl: null,
    thumbnailState: "placeholder",
    uploadedAt: "2026-05-02T21:00:00.000Z",
    tags: [],
    folderId: null,
    ...overrides,
  };
}
