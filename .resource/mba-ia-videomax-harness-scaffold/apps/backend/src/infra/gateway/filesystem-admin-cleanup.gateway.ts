import { rm } from "node:fs/promises";
import type {
  AdminCleanupGateway,
  AdminCleanupReport,
  AdminCleanupTarget,
} from "@/domain/admin/admin-cleanup.gateway";

export type AdminCleanupLogger = {
  warn(payload: Record<string, unknown>): void;
};

export type AdminCleanupFailureProbe = (path: string) => void;

const NOOP_PROBE: AdminCleanupFailureProbe = () => undefined;

export class FilesystemAdminCleanupGateway implements AdminCleanupGateway {
  constructor(
    private readonly logger: AdminCleanupLogger = consoleLogger(),
    private readonly failureProbe: AdminCleanupFailureProbe = NOOP_PROBE,
  ) {}

  async cleanupVideoArtifacts(input: {
    userId: string;
    targets: AdminCleanupTarget[];
  }): Promise<AdminCleanupReport> {
    const failed: AdminCleanupReport["failed"] = [];
    for (const target of input.targets) {
      await this.removePath(target.storagePath, target.videoId, failed);
      if (target.thumbnailPath) {
        await this.removePath(target.thumbnailPath, target.videoId, failed);
      }
    }
    if (failed.length > 0) {
      this.logger.warn({
        event: "admin_cleanup_partial_failure",
        userId: input.userId,
        attempted: input.targets.length,
        failed,
      });
    }
    return { userId: input.userId, attempted: input.targets.length, failed };
  }

  private async removePath(
    path: string,
    videoId: string,
    failed: AdminCleanupReport["failed"],
  ): Promise<void> {
    try {
      this.failureProbe(path);
      await rm(path, { force: true });
    } catch (error) {
      failed.push({
        path,
        videoId,
        reason: error instanceof Error ? error.message : "unknown error",
      });
    }
  }
}

function consoleLogger(): AdminCleanupLogger {
  return {
    warn(payload) {
      console.warn(JSON.stringify(payload));
    },
  };
}
