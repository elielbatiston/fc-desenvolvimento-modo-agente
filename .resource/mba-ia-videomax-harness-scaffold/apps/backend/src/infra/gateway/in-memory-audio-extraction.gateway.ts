import type {
  AudioExtractionGateway,
  ExtractAudioInput,
  ExtractedAudio,
} from "@/domain/video/audio-extraction.gateway";
import { AudioExtractionFailedError } from "@/domain/video/errors";

export class InMemoryAudioExtractionGateway implements AudioExtractionGateway {
  private failingPaths = new Set<string>();
  private failingVideos = new Set<string>();

  failFor(storagePath: string): void {
    this.failingPaths.add(storagePath);
  }

  failForVideo(videoId: string): void {
    this.failingVideos.add(videoId);
  }

  reset(): void {
    this.failingPaths.clear();
    this.failingVideos.clear();
  }

  extract(input: ExtractAudioInput): Promise<ExtractedAudio> {
    if (this.failingVideos.has(input.videoId)) {
      return Promise.reject(
        new AudioExtractionFailedError(`fake audio extraction failed for ${input.videoId}`),
      );
    }
    if (this.failingPaths.has(input.storagePath)) {
      return Promise.reject(
        new AudioExtractionFailedError(`fake audio extraction failed for ${input.storagePath}`),
      );
    }
    if (input.storagePath.includes("unreadable-audio")) {
      return Promise.reject(
        new AudioExtractionFailedError(`fake audio extraction failed for ${input.storagePath}`),
      );
    }
    return Promise.resolve({
      audioPath: `/tmp/${input.videoId}.ogg`,
      sizeBytes: 1024,
      durationSeconds: 30,
    });
  }

  cleanup(): Promise<void> {
    return Promise.resolve();
  }
}
