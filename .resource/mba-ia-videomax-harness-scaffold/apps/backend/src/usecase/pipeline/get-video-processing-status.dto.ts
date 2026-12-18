export type GetVideoProcessingStatusInput = {
  actorId: string;
  videoId: string;
};

export type GetVideoProcessingStatusOutput = {
  status: string;
  stage: string | null;
  attempt: number;
  nextAttemptAt: string | null;
  failureReason: string | null;
  detectedLanguage: string | null;
};
