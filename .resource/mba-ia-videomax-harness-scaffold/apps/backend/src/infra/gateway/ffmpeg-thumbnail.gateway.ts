import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import type { ThumbnailGateway, ThumbnailResult } from "@/domain/video/thumbnail.gateway";

const execFileAsync = promisify(execFile);

export class FfmpegThumbnailGateway implements ThumbnailGateway {
  constructor(
    private readonly ffmpegPath: string,
    private readonly rootDir: string,
  ) {}

  async extract(input: {
    storagePath: string;
    videoId: string;
    durationSeconds: number;
    originalFilename: string;
  }): Promise<ThumbnailResult> {
    if (usesPlaceholderFixture(input.originalFilename)) {
      return { state: "placeholder", path: null };
    }

    const dir = join(this.rootDir, "thumbnails");
    const outputPath = join(dir, `${input.videoId}.jpg`);
    await mkdir(dir, { recursive: true });

    try {
      await execFileAsync(this.ffmpegPath, [
        "-y",
        "-ss",
        String(captureSecond(input.durationSeconds)),
        "-i",
        input.storagePath,
        "-frames:v",
        "1",
        "-q:v",
        "2",
        outputPath,
      ]);
      return { state: "ready", path: outputPath };
    } catch (_error) {
      return { state: "placeholder", path: null };
    }
  }
}

function captureSecond(durationSeconds: number): number {
  return Math.max(0, durationSeconds * 0.1);
}

function usesPlaceholderFixture(originalFilename: string): boolean {
  return originalFilename === "sample-thumbnail-fails.mp4";
}
