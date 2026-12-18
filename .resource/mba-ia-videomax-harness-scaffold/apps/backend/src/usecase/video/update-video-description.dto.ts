import type { VideoActionInput, VideoMutationOutput } from "./video-action.dto";

export type UpdateVideoDescriptionInput = VideoActionInput & {
  description: string;
};

export type UpdateVideoDescriptionOutput = VideoMutationOutput;
