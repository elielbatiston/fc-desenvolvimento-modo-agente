export type TranscribedSegment = {
  startSeconds: number;
  endSeconds: number;
  text: string;
};

export type TranscriptionResult = {
  segments: TranscribedSegment[];
  language: string | null;
};

export interface TranscriptionGateway {
  transcribe(input: { audioPath: string; videoId: string }): Promise<TranscriptionResult>;
}
