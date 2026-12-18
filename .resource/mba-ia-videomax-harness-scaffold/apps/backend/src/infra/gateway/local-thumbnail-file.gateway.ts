import { readFile } from "node:fs/promises";
import { VideoNotFoundError } from "@/domain/video/errors";
import type { ThumbnailFileGateway } from "@/domain/video/thumbnail-file.gateway";

export class LocalThumbnailFileGateway implements ThumbnailFileGateway {
  async read(path: string, videoId: string): Promise<Uint8Array> {
    try {
      return await readFile(path);
    } catch {
      throw new VideoNotFoundError(videoId);
    }
  }
}
