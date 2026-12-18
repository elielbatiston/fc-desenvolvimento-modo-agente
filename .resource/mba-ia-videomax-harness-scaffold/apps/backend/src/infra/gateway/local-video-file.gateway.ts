import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { Readable } from "node:stream";
import { VideoFileMissingError } from "@/domain/video/errors";
import type { VideoFileGateway, VideoFileMetadata } from "@/domain/video/video-file.gateway";

export class LocalVideoFileGateway implements VideoFileGateway {
  async stat(path: string, videoId: string): Promise<VideoFileMetadata> {
    try {
      const info = await stat(path);
      return { totalSize: info.size };
    } catch {
      throw new VideoFileMissingError(videoId);
    }
  }

  openRange(path: string, start: number, end: number): Readable {
    return createReadStream(path, { start, end });
  }
}
