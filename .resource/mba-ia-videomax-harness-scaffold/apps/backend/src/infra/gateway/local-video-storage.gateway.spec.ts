import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DiskWriteFailedError } from "@/domain/video/errors";
import { LocalVideoStorageGateway } from "./local-video-storage.gateway";

let tempDir: string | null = null;

afterEach(async () => {
  if (tempDir) await rm(tempDir, { force: true, recursive: true });
  tempDir = null;
});

describe("LocalVideoStorageGateway", () => {
  it("writes_completed_upload_to_stable_internal_path", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "videomax-storage-"));
    const gateway = new LocalVideoStorageGateway(tempDir);

    const stored = await gateway.storeOriginal({
      userId: "user-1",
      videoId: "video-1",
      originalFilename: "Sample.MP4",
      content: streamBytes("abc"),
    });

    await expect(readFile(stored.storagePath, "utf8")).resolves.toBe("abc");
    expect(stored.storagePath).toContain("original.mp4");
    expect(stored.fileSizeBytes).toBe(3);
  });

  it("removes_temp_file_when_stream_errors", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "videomax-storage-"));
    const gateway = new LocalVideoStorageGateway(tempDir);

    await expect(
      gateway.storeOriginal({
        userId: "user-1",
        videoId: "video-1",
        originalFilename: "Sample.mp4",
        content: failingStream(),
      }),
    ).rejects.toThrow(DiskWriteFailedError);

    await expect(readFile(join(tempDir, "user-1/video-1/.original.mp4.part"))).rejects.toThrow();
  });

  it("maps_directory_creation_failure_to_disk_write_failed", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "videomax-storage-file-"));
    const rootFile = join(tempDir, "storage-root");
    await writeFile(rootFile, "not a directory");
    const gateway = new LocalVideoStorageGateway(rootFile);

    await expect(
      gateway.storeOriginal({
        userId: "user-1",
        videoId: "video-1",
        originalFilename: "Sample.mp4",
        content: streamBytes("abc"),
      }),
    ).rejects.toThrow(DiskWriteFailedError);
  });

  it("supports_deterministic_cleanup_failure_for_video_id", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "videomax-storage-"));
    const gateway = new LocalVideoStorageGateway(tempDir, "video-1");

    await expect(gateway.discard(join(tempDir, "user-1", "video-1", "original.mp4"))).rejects.toThrow(
      /Deterministic cleanup failure/,
    );
  });
});

async function* streamBytes(value: string): AsyncIterable<Uint8Array> {
  await Promise.resolve();
  yield Buffer.from(value);
}

async function* failingStream(): AsyncIterable<Uint8Array> {
  await Promise.resolve();
  yield Buffer.from("partial");
  throw new Error("stream failed");
}
