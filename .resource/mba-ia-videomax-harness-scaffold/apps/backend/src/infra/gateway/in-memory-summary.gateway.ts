import type { SummaryGateway, SummaryResult } from "@/domain/video/summary.gateway";
import { SummaryGenerationFailedError } from "@/domain/video/errors";

const DEFAULT_RESULT: SummaryResult = {
  overview: "A short test video discussing transcription and summary generation.",
  keyTopics: ["Transcription pipeline", "Whisper API", "GPT-4.1 nano"],
};

export class InMemorySummaryGateway implements SummaryGateway {
  private resultByVideo = new Map<string, SummaryResult>();
  private failingVideos = new Set<string>();

  configure(videoId: string, result: SummaryResult): void {
    this.resultByVideo.set(videoId, result);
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

  summarize(input: { transcriptionText: string; videoId: string }): Promise<SummaryResult> {
    if (this.failingVideos.has(input.videoId)) {
      return Promise.reject(
        new SummaryGenerationFailedError(`fake summary failed for ${input.videoId}`),
      );
    }
    const result = this.resultByVideo.get(input.videoId) ?? DEFAULT_RESULT;
    return Promise.resolve(result);
  }
}
