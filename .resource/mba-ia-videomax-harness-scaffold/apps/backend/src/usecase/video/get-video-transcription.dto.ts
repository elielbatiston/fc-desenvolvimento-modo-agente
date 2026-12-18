export type GetVideoTranscriptionInput = {
  actorId: string;
  videoId: string;
};

export type GetVideoTranscriptionSegmentOutput = {
  index: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
};

export type GetVideoTranscriptionOutput = {
  status: string;
  stage: string | null;
  detectedLanguage: string | null;
  segments: GetVideoTranscriptionSegmentOutput[];
};
