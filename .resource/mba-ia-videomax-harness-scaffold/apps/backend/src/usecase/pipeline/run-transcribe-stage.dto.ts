export type RunTranscribeStageInput = {
  videoId: string;
  workerId: string;
};

export type RunTranscribeStageOutput = {
  videoId: string;
  status: "summarizing" | "transcribing" | "failed";
  failureReason: string | null;
  attempt: number;
  nextAttemptAt: string | null;
};
