export type ExtractedAudio = {
  audioPath: string;
  sizeBytes: number;
  durationSeconds: number;
};

export type ExtractAudioInput = {
  videoId: string;
  storagePath: string;
};

export interface AudioExtractionGateway {
  extract(input: ExtractAudioInput): Promise<ExtractedAudio>;
  cleanup(audioPath: string): Promise<void>;
}
