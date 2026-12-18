import type { Video } from "@/domain/video/video.entity";

export type VideoActionInput = {
  actorId: string;
  videoId: string;
};

export type VideoMutationOutput = {
  video: {
    id: string;
    title: string;
    description: string;
    updatedAt: string;
  };
};

export function toVideoMutationOutput(video: Video): VideoMutationOutput {
  return {
    video: {
      id: video.id,
      title: video.title,
      description: video.description,
      updatedAt: video.updatedAt.toISOString(),
    },
  };
}
