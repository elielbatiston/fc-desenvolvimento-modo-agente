import { Transcription } from "@/domain/transcription/transcription.entity";

type DecimalLike = { toNumber(): number };

export type TranscriptionRow = {
  id: string;
  videoId: string;
  detectedLanguage: string | null;
  createdAt: Date;
  updatedAt: Date;
  segments: SegmentRow[];
};

export type SegmentRow = {
  id: string;
  transcriptionId: string;
  segmentIndex: number;
  startSeconds: DecimalLike | number | string;
  endSeconds: DecimalLike | number | string;
  text: string;
};

export function toTranscriptionEntity(row: TranscriptionRow): Transcription {
  const segments = [...row.segments]
    .sort((left, right) => left.segmentIndex - right.segmentIndex)
    .map((segment) => ({
      startSeconds: toNumber(segment.startSeconds),
      endSeconds: toNumber(segment.endSeconds),
      text: segment.text,
    }));
  return Transcription.restore({
    id: row.id,
    videoId: row.videoId,
    detectedLanguage: row.detectedLanguage,
    segments,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toTranscriptionWrite(transcription: Transcription): {
  id: string;
  videoId: string;
  detectedLanguage: string | null;
  segments: { startSeconds: string; endSeconds: string; text: string }[];
} {
  return {
    id: transcription.id,
    videoId: transcription.videoId,
    detectedLanguage: transcription.detectedLanguage,
    segments: transcription.segments.map((segment) => ({
      startSeconds: segment.startSeconds.toFixed(3),
      endSeconds: segment.endSeconds.toFixed(3),
      text: segment.text,
    })),
  };
}

function toNumber(value: DecimalLike | number | string): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}
