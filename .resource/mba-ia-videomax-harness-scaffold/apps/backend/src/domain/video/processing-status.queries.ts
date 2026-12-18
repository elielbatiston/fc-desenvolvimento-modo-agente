export type ProcessingStatusReadModel = {
  videoId: string;
  userId: string;
  status: string;
  stage: string | null;
  attempt: number;
  nextAttemptAt: string | null;
  failureReason: string | null;
  detectedLanguage: string | null;
};

export interface ProcessingStatusQueries {
  findByVideoId(videoId: string): Promise<ProcessingStatusReadModel | null>;
}
