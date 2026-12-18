export type RetryFailedVideoInput = {
  actorId: string;
  videoId: string;
};

export type RetryFailedVideoOutput = {
  status: "validating" | "transcribing" | "summarizing";
  stage: "validate" | "transcribe" | "summarize";
  attempt: 0;
  nextAttemptAt: string;
  failureReason: null;
};
