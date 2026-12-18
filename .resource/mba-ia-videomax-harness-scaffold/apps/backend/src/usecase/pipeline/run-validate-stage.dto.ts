export type RunValidateStageInput = {
  videoId: string;
  workerId: string;
};

export type RunValidateStageOutput = {
  videoId: string;
  status: "transcribing" | "failed";
  failureReason: string | null;
};
