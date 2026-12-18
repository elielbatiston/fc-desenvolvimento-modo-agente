import { execFile } from "node:child_process";
import { mkdir, stat, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import type {
  AudioExtractionGateway,
  ExtractAudioInput,
  ExtractedAudio,
} from "@/domain/video/audio-extraction.gateway";
import { AudioExtractionFailedError } from "@/domain/video/errors";

const execFileAsync = promisify(execFile);

export class FfmpegAudioExtractionGateway implements AudioExtractionGateway {
  constructor(
    private readonly ffmpegPath: string,
    private readonly rootDir: string,
    private readonly maxBytes: number,
  ) {}

  async extract(input: ExtractAudioInput): Promise<ExtractedAudio> {
    const dir = join(this.rootDir, "audio");
    await mkdir(dir, { recursive: true });
    const audioPath = join(dir, `${input.videoId}.ogg`);
    await mkdir(dirname(audioPath), { recursive: true });

    try {
      await execFileAsync(this.ffmpegPath, [
        "-y",
        "-i",
        input.storagePath,
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "libopus",
        "-b:a",
        "32k",
        audioPath,
      ]);
    } catch (error) {
      throw new AudioExtractionFailedError(
        error instanceof Error ? error.message : String(error),
      );
    }

    const stats = await stat(audioPath);
    if (stats.size > this.maxBytes) {
      await unlink(audioPath).catch(() => undefined);
      throw new AudioExtractionFailedError(
        `extracted audio exceeds ${this.maxBytes} bytes`,
      );
    }
    return { audioPath, sizeBytes: stats.size, durationSeconds: 0 };
  }

  async cleanup(audioPath: string): Promise<void> {
    await unlink(audioPath).catch(() => undefined);
  }
}
