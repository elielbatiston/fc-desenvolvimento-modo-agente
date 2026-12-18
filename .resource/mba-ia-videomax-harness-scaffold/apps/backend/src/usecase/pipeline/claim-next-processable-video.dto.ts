export type ClaimNextProcessableVideoInput = {
  workerId: string;
  leaseTtlSeconds: number;
};

export type ClaimNextProcessableVideoOutput = {
  videoId: string;
  stage: "validate" | "transcribe" | "summarize";
  attempt: number;
  leaseExpiresAt: string;
} | null;
