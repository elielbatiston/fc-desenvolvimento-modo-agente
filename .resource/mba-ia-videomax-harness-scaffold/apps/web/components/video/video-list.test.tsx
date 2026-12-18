import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VideoList } from "./video-list";
import type { VideoSummary } from "@/lib/videos-api";

describe("VideoList", () => {
  it("renders_uploaded_video_with_status_and_thumbnail", () => {
    const markup = renderToStaticMarkup(
      <VideoList videos={[makeVideo({ thumbnailUrl: "https://media.example.test/thumb.jpg" })]} />,
    );

    expect(markup).toContain("Lecture 05");
    expect(markup).toContain("validating");
    expect(markup).toContain("https://media.example.test/thumb.jpg");
  });

  it("renders_placeholder_when_thumbnail_is_missing", () => {
    const markup = renderToStaticMarkup(
      <VideoList videos={[makeVideo({ thumbnailUrl: null, thumbnailState: "placeholder" })]} />,
    );

    expect(markup).toContain("placeholder");
  });

  it("renders_backend_media_thumbnail_paths", () => {
    const markup = renderToStaticMarkup(<VideoList videos={[makeVideo({ thumbnailUrl: "/media/thumb.jpg" })]} />);

    expect(markup).toContain("/media/thumb.jpg");
    expect(markup).not.toContain("placeholder");
  });
});

function makeVideo(overrides: Partial<VideoSummary>): VideoSummary {
  return {
    id: "video-1",
    title: "Lecture 05",
    description: "",
    originalFilename: "Lecture 05.mp4",
    fileSizeBytes: 1024,
    durationSeconds: 12,
    containerFormat: "mp4",
    status: "validating",
    failureReason: null,
    thumbnailUrl: "/media/thumb.jpg",
    thumbnailState: "ready",
    uploadedAt: "2026-05-02T21:00:00.000Z",
    tags: [],
    folderId: null,
    ...overrides,
  };
}
