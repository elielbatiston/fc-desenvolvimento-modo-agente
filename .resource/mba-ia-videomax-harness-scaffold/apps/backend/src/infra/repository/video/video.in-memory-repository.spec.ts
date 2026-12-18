import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import { VideoId } from "@/domain/video/video-id.vo";
import { InMemoryVideoRepository } from "./video.in-memory-repository";

describe("InMemoryVideoRepository", () => {
  it("saves_and_finds_owned_videos", async () => {
    const repository = new InMemoryVideoRepository();
    const video = makeVideo("Owner.mp4");

    await repository.save(video);

    await expect(repository.findById(VideoId.from(video.id))).resolves.toBe(video);
    await expect(repository.findByOwner("user-1")).resolves.toEqual([video]);
  });
});

function makeVideo(originalFilename: string): Video {
  return Video.create({
    userId: "user-1",
    originalFilename,
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: `/storage/${originalFilename}`,
  });
}
