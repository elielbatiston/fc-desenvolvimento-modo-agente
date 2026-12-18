import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FilesystemAdminCleanupGateway, type AdminCleanupLogger } from "./filesystem-admin-cleanup.gateway";

describe("FilesystemAdminCleanupGateway", () => {
  it("removes_artifact_files_and_returns_empty_failed_list", async () => {
    const dir = mkdtempSync(join(tmpdir(), "admin-cleanup-"));
    const original = join(dir, "original.mp4");
    const thumb = join(dir, "thumb.jpg");
    writeFileSync(original, "video");
    writeFileSync(thumb, "image");
    const logger = new RecordingLogger();
    const gateway = new FilesystemAdminCleanupGateway(logger);

    const report = await gateway.cleanupVideoArtifacts({
      userId: "u-1",
      targets: [{ videoId: "v-1", storagePath: original, thumbnailPath: thumb }],
    });

    expect(report.failed).toEqual([]);
    expect(existsSync(original)).toBe(false);
    expect(existsSync(thumb)).toBe(false);
    expect(logger.entries).toEqual([]);
    rmSync(dir, { recursive: true, force: true });
  });

  it("logs_warning_when_failure_probe_throws", async () => {
    const logger = new RecordingLogger();
    const gateway = new FilesystemAdminCleanupGateway(logger, () => {
      throw new Error("simulated failure");
    });

    const report = await gateway.cleanupVideoArtifacts({
      userId: "u-2",
      targets: [
        { videoId: "v-2", storagePath: "/non/existent/path/original.bin", thumbnailPath: null },
      ],
    });

    expect(report.failed).toHaveLength(1);
    expect(report.failed[0]?.reason).toContain("simulated failure");
    expect(logger.entries[0]).toMatchObject({
      event: "admin_cleanup_partial_failure",
      userId: "u-2",
    });
  });
});

class RecordingLogger implements AdminCleanupLogger {
  readonly entries: Record<string, unknown>[] = [];

  warn(payload: Record<string, unknown>): void {
    this.entries.push(payload);
  }
}
