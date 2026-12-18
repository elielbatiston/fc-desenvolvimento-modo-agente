import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UploadPanel } from "./upload-panel";

describe("UploadPanel", () => {
  it("renders_drop_zone_and_picker", () => {
    const markup = renderToStaticMarkup(<UploadPanel onUploaded={() => undefined} />);

    expect(markup).toContain("Drop your video here");
    expect(markup).toContain("Upload video");
  });

  it("shows_supported_formats_and_size_limit", () => {
    const markup = renderToStaticMarkup(<UploadPanel onUploaded={() => undefined} />);

    expect(markup).toContain("MP4");
    expect(markup).toContain("max 2GB");
  });
});
