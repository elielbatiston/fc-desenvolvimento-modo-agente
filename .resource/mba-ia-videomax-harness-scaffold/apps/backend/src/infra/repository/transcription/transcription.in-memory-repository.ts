import type { Transcription } from "@/domain/transcription/transcription.entity";
import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";

export class InMemoryTranscriptionRepository implements TranscriptionRepository {
  private readonly byVideoId = new Map<string, Transcription>();

  findByVideoId(videoId: string): Promise<Transcription | null> {
    return Promise.resolve(this.byVideoId.get(videoId) ?? null);
  }

  replaceForVideo(transcription: Transcription): Promise<void> {
    this.byVideoId.set(transcription.videoId, transcription);
    return Promise.resolve();
  }

  deleteByVideoId(videoId: string): Promise<void> {
    this.byVideoId.delete(videoId);
    return Promise.resolve();
  }

  all(): Transcription[] {
    return [...this.byVideoId.values()];
  }
}
