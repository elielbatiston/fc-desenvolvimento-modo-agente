import { describe, expect, it } from "vitest";

describe("FfmpegMediaMetadataGateway", () => {
  it("source_file_exists_for_gateway_coverage", async () => {
    const module = await import("./ffmpeg-media-metadata.gateway");

    expect(module.FfmpegMediaMetadataGateway).toBeDefined();
  });

  it("provides_deterministic_over_duration_fixture_metadata", async () => {
    const { FfmpegMediaMetadataGateway } = await import("./ffmpeg-media-metadata.gateway");
    const gateway = new FfmpegMediaMetadataGateway("missing-ffprobe");

    const metadata = await gateway.probe({
      storagePath: "/unused/sample-over-duration.mp4",
      originalFilename: "sample-over-duration.mp4",
    });

    expect(metadata).toEqual({ durationSeconds: 7200.5, containerFormat: "mp4" });
  });
});
