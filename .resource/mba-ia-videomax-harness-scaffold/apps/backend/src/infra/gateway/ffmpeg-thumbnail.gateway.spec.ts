import { describe, expect, it } from "vitest";
import { FfmpegThumbnailGateway } from "./ffmpeg-thumbnail.gateway";

describe("FfmpegThumbnailGateway", () => {
  it("uses_placeholder_for_thumbnail_failure_fixture", async () => {
    const gateway = new FfmpegThumbnailGateway("missing-ffmpeg", "/unused");

    const thumbnail = await gateway.extract({
      storagePath: "/unused/original.mp4",
      videoId: "video-1",
      durationSeconds: 1,
      originalFilename: "sample-thumbnail-fails.mp4",
    });

    expect(thumbnail).toEqual({ state: "placeholder", path: null });
  });
});
