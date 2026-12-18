import type {
  TranscribedSegment,
  TranscriptionGateway,
  TranscriptionResult,
} from "@/domain/video/transcription.gateway";
import { TranscriptionServiceUnavailableError } from "@/domain/video/errors";

const DEFAULT_RESULT: TranscriptionResult = {
  segments: [
    { startSeconds: 0, endSeconds: 1.5, text: "hello world" },
    { startSeconds: 1.5, endSeconds: 3, text: "this is a test transcription" },
  ],
  language: "en",
};

export class InMemoryTranscriptionGateway implements TranscriptionGateway {
  private resultByVideo = new Map<string, TranscriptionResult>();
  private failingVideos = new Set<string>();

  configure(videoId: string, segments: TranscribedSegment[], language: string | null): void {
    this.resultByVideo.set(videoId, { segments, language });
    this.failingVideos.delete(videoId);
  }

  failFor(videoId: string): void {
    this.failingVideos.add(videoId);
  }

  succeedFor(videoId: string): void {
    this.failingVideos.delete(videoId);
  }

  reset(): void {
    this.resultByVideo.clear();
    this.failingVideos.clear();
  }

  transcribe(input: { audioPath: string; videoId: string }): Promise<TranscriptionResult> {
    if (this.failingVideos.has(input.videoId)) {
      return Promise.reject(
        new TranscriptionServiceUnavailableError(`fake transcription failed for ${input.videoId}`),
      );
    }
    const result = this.resultByVideo.get(input.videoId) ?? DEFAULT_RESULT;
    return Promise.resolve(result);
  }
}
