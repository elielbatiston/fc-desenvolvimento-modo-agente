export type GetVideoSummaryInput = {
  actorId: string;
  videoId: string;
};

export type GetVideoSummaryOutput = {
  status: string;
  stage: string | null;
  overview: string | null;
  keyTopics: string[];
  failureReason: string | null;
};
