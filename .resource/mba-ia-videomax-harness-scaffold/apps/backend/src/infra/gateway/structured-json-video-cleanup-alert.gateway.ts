import type { VideoCleanupAlertGateway, VideoCleanupWarning } from "@/domain/video/video-cleanup-alert.gateway";

export class StructuredJsonVideoCleanupAlertGateway implements VideoCleanupAlertGateway {
  warn(input: VideoCleanupWarning): void {
    console.warn(JSON.stringify({ level: "warn", event: "video_cleanup_failed", ...input }));
  }
}
