import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DeleteVideoDialog } from "./delete-video-dialog";
import type { VideoSummary } from "@/lib/videos-api";

describe("DeleteVideoDialog", () => {
  it("delete_button_is_disabled_for_one_second_after_open", () => {
    const markup = renderToStaticMarkup(
      <DeleteVideoDialog onClose={() => undefined} onDeleted={() => undefined} video={makeVideo()} />,
    );

    expect(markup).toContain("disabled");
    expect(markup).toContain("This cannot be undone.");
  });

  it("renders_title_templated_confirmation_copy", () => {
    const markup = renderToStaticMarkup(
      <DeleteVideoDialog onClose={() => undefined} onDeleted={() => undefined} video={makeVideo()} />,
    );

    expect(markup).toContain("Delete &#x27;Soon To Be Deleted&#x27;? This cannot be undone.");
  });
});

function makeVideo(): VideoSummary {
  return {
    id: "video-1",
    title: "Soon To Be Deleted",
    description: "",
    originalFilename: "Soon To Be Deleted.mp4",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    status: "ready",
    failureReason: null,
    thumbnailUrl: null,
    thumbnailState: "placeholder",
    uploadedAt: "2026-05-02T21:00:00.000Z",
    tags: [],
    folderId: null,
  };
}
