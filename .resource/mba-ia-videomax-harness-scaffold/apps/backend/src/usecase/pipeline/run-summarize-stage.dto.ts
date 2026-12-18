export type RunSummarizeStageInput = {
  videoId: string;
  workerId: string;
};

export type RunSummarizeStageOutput = {
  videoId: string;
  status: "ready" | "summarizing" | "failed";
  failureReason: string | null;
  attempt: number;
  nextAttemptAt: string | null;
};
