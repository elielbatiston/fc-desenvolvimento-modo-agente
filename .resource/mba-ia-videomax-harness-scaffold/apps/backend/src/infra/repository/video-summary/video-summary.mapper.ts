import { VideoSummary } from "@/domain/video-summary/video-summary.entity";

export type VideoSummaryRow = {
  id: string;
  videoId: string;
  overview: string;
  keyTopics: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export function toVideoSummaryEntity(row: VideoSummaryRow): VideoSummary {
  return VideoSummary.restore({
    id: row.id,
    videoId: row.videoId,
    overview: row.overview,
    keyTopics: parseTopics(row.keyTopics),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toVideoSummaryWrite(summary: VideoSummary): {
  id: string;
  videoId: string;
  overview: string;
  keyTopics: string[];
} {
  return {
    id: summary.id,
    videoId: summary.videoId,
    overview: summary.overview,
    keyTopics: summary.keyTopics,
  };
}

function parseTopics(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}
