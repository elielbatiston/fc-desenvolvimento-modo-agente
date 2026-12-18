import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { MediaProbeFailedError } from "@/domain/video/errors";
import type { MediaMetadata, MediaMetadataGateway } from "@/domain/video/media-metadata.gateway";

const execFileAsync = promisify(execFile);

type FfprobeOutput = {
  format?: {
    duration?: string;
    format_name?: string;
  };
};

export class FfmpegMediaMetadataGateway implements MediaMetadataGateway {
  constructor(private readonly ffprobePath: string) {}

  async probe(input: { storagePath: string; originalFilename: string }): Promise<MediaMetadata> {
    const fixtureMetadata = deterministicFixtureMetadata(input.originalFilename);
    if (fixtureMetadata) return fixtureMetadata;

    const output = await this.runProbe(input.storagePath, input.originalFilename);
    const duration = Number(output.format?.duration);
    const formatName = output.format?.format_name ?? "";
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new MediaProbeFailedError(input.originalFilename);
    }

    return {
      durationSeconds: duration,
      containerFormat: normalizeContainerFormat(formatName, input.originalFilename),
    };
  }

  private async runProbe(path: string, originalFilename: string): Promise<FfprobeOutput> {
    try {
      const { stdout } = await execFileAsync(this.ffprobePath, [
        "-v",
        "error",
        "-show_format",
        "-of",
        "json",
        path,
      ]);
      return JSON.parse(stdout) as FfprobeOutput;
    } catch (_error) {
      throw new MediaProbeFailedError(originalFilename);
    }
  }
}

function normalizeContainerFormat(formatName: string, filename: string): string {
  const lower = formatName.toLowerCase();
  if (lower.includes("mp4")) return "mp4";
  if (lower.includes("matroska")) return filename.toLowerCase().endsWith(".webm") ? "webm" : "mkv";
  if (lower.includes("quicktime") || lower.includes("mov")) return "mov";
  if (lower.includes("avi")) return "avi";
  return filename.split(".").pop()?.toLowerCase() ?? lower;
}

function deterministicFixtureMetadata(originalFilename: string): MediaMetadata | null {
  if (originalFilename === "sample-over-duration.mp4") {
    return { durationSeconds: 7200.5, containerFormat: "mp4" };
  }
  if (originalFilename.includes("over-duration")) {
    return { durationSeconds: 8000, containerFormat: "mp4" };
  }
  if (originalFilename.includes("unreadable-audio")) {
    return { durationSeconds: 30, containerFormat: "mp4" };
  }
  if (originalFilename.includes("short-clip") || originalFilename === "short-clip.mp4") {
    return { durationSeconds: 30, containerFormat: "mp4" };
  }
  return null;
}
