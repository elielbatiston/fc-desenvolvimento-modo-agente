import { describe, expect, it, vi } from "vitest";
import {
  UploadQueueModel,
  canStartUpload,
  createUploadItem,
  formatBytes,
  progressPercent,
  validateUploadFile,
} from "./upload-queue";

describe("upload queue", () => {
  it("rejects_unsupported_extension_before_upload", () => {
    expect(validateUploadFile({ name: "clip.wmv", size: 100 })).toEqual({
      ok: false,
      message: "Only MP4, MOV, MKV, WEBM, and AVI files are supported",
    });
  });

  it("rejects_file_above_two_gb_before_upload", () => {
    expect(validateUploadFile({ name: "clip.mp4", size: 2_147_483_649 })).toEqual({
      ok: false,
      message: "Files must be at most 2GB",
    });
  });

  it("queues_second_file_until_first_finishes", () => {
    vi.spyOn(Date, "now").mockReturnValue(1);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const queue = new UploadQueueModel();
    queue.enqueue([
      { name: "one.mp4", size: 10 },
      { name: "two.mp4", size: 10 },
    ]);

    const first = queue.startNext();
    const second = queue.startNext();

    expect(first?.file.name).toBe("one.mp4");
    expect(second).toBeNull();
    expect(queue.items().map((item) => item.status)).toEqual(["uploading", "queued"]);
  });

  it("blocks_new_transfer_when_an_upload_start_is_scheduled", () => {
    const items = [createUploadItem({ name: "queued.mp4", size: 10 })];

    expect(canStartUpload(true, items)).toBe(false);
  });

  it("computes_percentage_and_byte_labels", () => {
    expect(progressPercent(50, 100)).toBe(50);
    expect(formatBytes(1_048_576)).toBe("1 MB");
  });

  it("surfaces_interrupted_retry_state", () => {
    const queue = new UploadQueueModel();
    const [item] = queue.enqueue([{ name: "one.mp4", size: 10 }]).accepted;

    queue.fail(item?.id ?? "");

    expect(queue.items()[0]?.message).toBe("Upload interrupted - retry");
  });
});
