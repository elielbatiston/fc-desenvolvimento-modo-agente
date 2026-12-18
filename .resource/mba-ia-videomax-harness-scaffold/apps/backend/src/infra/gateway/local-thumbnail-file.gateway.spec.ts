import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { VideoNotFoundError } from "@/domain/video/errors";
import { LocalThumbnailFileGateway } from "./local-thumbnail-file.gateway";

describe("LocalThumbnailFileGateway", () => {
  it("reads_thumbnail_bytes_from_disk", async () => {
    const path = await writeTempThumbnail();
    const gateway = new LocalThumbnailFileGateway();

    try {
      await expect(gateway.read(path, "video-1")).resolves.toEqual(Buffer.from("jpg"));
    } finally {
      await rm(join(path, ".."), { recursive: true, force: true });
    }
  });

  it("maps_missing_thumbnail_to_video_not_found", async () => {
    const gateway = new LocalThumbnailFileGateway();

    await expect(gateway.read("/missing/thumb.jpg", "video-1")).rejects.toThrowError(VideoNotFoundError);
  });
});

async function writeTempThumbnail(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "videomax-thumbnail-file-"));
  const path = join(dir, "thumbnail.jpg");
  await writeFile(path, "jpg");
  return path;
}
