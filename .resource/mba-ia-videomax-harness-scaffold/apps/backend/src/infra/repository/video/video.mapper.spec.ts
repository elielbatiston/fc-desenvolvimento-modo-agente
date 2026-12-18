import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import { toVideoEntity, toVideoPersistence } from "./video.mapper";

describe("video mapper", () => {
  it("maps_video_aggregate_to_prisma_row", () => {
    const video = makeVideo();

    const row = toVideoPersistence(video);

    expect(row.originalFilename).toBe("Sample.mp4");
    expect(row.fileSizeBytes).toBe(1024n);
    expect(row.status).toBe("validating");
  });

  it("restores_video_aggregate_from_prisma_row", () => {
    const row = toVideoPersistence(makeVideo());

    const video = toVideoEntity(row);

    expect(video.title).toBe("Sample");
    expect(video.containerFormat).toBe("mp4");
  });
});

function makeVideo(): Video {
  return Video.create({
    userId: "user-1",
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
  });
}
