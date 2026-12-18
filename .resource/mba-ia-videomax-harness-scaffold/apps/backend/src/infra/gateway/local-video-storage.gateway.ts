import { createWriteStream } from "node:fs";
import { mkdir, rm, rename } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { DiskWriteFailedError } from "@/domain/video/errors";
import type {
  StoreOriginalVideoInput,
  StoredOriginalVideo,
  VideoStorageGateway,
} from "@/domain/video/video-storage.gateway";

export class LocalVideoStorageGateway implements VideoStorageGateway {
  constructor(
    private readonly rootDir: string,
    private readonly cleanupFailureVideoId = "",
  ) {}

  async storeOriginal(input: StoreOriginalVideoInput): Promise<StoredOriginalVideo> {
    const dir = join(this.rootDir, input.userId, input.videoId);
    const extension = extname(input.originalFilename).toLowerCase();
    const stablePath = join(dir, `original${extension}`);
    const tempPath = join(dir, `.${basename(stablePath)}.part`);

    try {
      await mkdir(dir, { recursive: true });
      const counter = { bytes: 0 };
      const countedContent = countBytes(input.content, counter);
      await pipeline(Readable.from(countedContent), createWriteStream(tempPath, { flags: "wx" }));
      await rename(tempPath, stablePath);
      return { storagePath: stablePath, fileSizeBytes: counter.bytes };
    } catch (_error) {
      await discardPartialFile(this, tempPath);
      throw new DiskWriteFailedError();
    }
  }

  async discard(path: string): Promise<void> {
    if (this.shouldFailCleanup(path)) {
      throw new Error(`Deterministic cleanup failure for "${path}".`);
    }
    await rm(path, { force: true });
  }

  private shouldFailCleanup(path: string): boolean {
    if (!this.cleanupFailureVideoId) return false;
    return path.includes(this.cleanupFailureVideoId);
  }
}

async function discardPartialFile(storage: VideoStorageGateway, path: string): Promise<void> {
  try {
    await storage.discard(path);
  } catch {
    return;
  }
}

async function* countBytes(
  source: AsyncIterable<Uint8Array>,
  counter: { bytes: number },
): AsyncIterable<Uint8Array> {
  for await (const chunk of source) {
    counter.bytes += chunk.byteLength;
    yield chunk;
  }
}
