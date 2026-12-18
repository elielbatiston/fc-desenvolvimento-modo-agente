import type { Video } from "@/domain/video/video.entity";

export type UploadVideoInput = {
  actorId: string;
  originalFilename: string;
  content: AsyncIterable<Uint8Array>;
  reportedSizeBytes: number | null;
};

export type UploadedVideoOutput = {
  id: string;
  originalFilename: string;
  title: string;
  description: string;
  fileSizeBytes: number;
  durationSeconds: number | null;
  containerFormat: string;
  status: string;
  failureReason: string | null;
  thumbnailUrl: string | null;
  thumbnailState: "ready" | "placeholder";
  uploadedAt: string;
  tags: Array<{ id: string; name: string }>;
  folderId: string | null;
};

export type UploadVideoOutput = {
  video: UploadedVideoOutput;
};

export function toUploadVideoOutput(video: Video, publicMediaPath: string): UploadVideoOutput {
  return {
    video: {
      id: video.id,
      originalFilename: video.originalFilename,
      title: video.title,
      description: video.description,
      fileSizeBytes: video.fileSizeBytes,
      durationSeconds: video.durationSeconds,
      containerFormat: video.containerFormat,
      status: video.status,
      failureReason: video.failureReason,
      thumbnailUrl: video.thumbnailPath ? `${publicMediaPath}/thumbnails/${video.id}.jpg` : null,
      thumbnailState: video.thumbnailState,
      uploadedAt: video.uploadedAt.toISOString(),
      tags: [],
      folderId: video.folderId,
    },
  };
}
