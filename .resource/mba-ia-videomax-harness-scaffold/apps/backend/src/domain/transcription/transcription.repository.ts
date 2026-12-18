import type { Transcription } from "./transcription.entity";

export interface TranscriptionRepository {
  findByVideoId(videoId: string): Promise<Transcription | null>;
  replaceForVideo(transcription: Transcription): Promise<void>;
  deleteByVideoId(videoId: string): Promise<void>;
}
