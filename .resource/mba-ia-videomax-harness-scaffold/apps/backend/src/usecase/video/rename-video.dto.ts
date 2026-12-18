import type { VideoActionInput, VideoMutationOutput } from "./video-action.dto";

export type RenameVideoInput = VideoActionInput & {
  title: string;
};

export type RenameVideoOutput = VideoMutationOutput;
