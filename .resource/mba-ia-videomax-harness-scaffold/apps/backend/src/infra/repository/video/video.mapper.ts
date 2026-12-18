import { Video, type ThumbnailState } from "@/domain/video/video.entity";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";
import type { VideoStatusValue } from "@/domain/video/video-status.vo";

type DecimalLike = { toNumber(): number };

export type VideoPersistenceRecord = {
  id: string;
  userId: string;
  originalFilename: string;
  title: string;
  description: string;
  fileSizeBytes: bigint | number;
  durationSeconds: DecimalLike | number | string | null;
  containerFormat: string;
  storagePath: string;
  thumbnailPath: string | null;
  thumbnailState: string;
  status: string;
  failureReason: string | null;
  uploadedAt: Date;
  updatedAt: Date;
  currentStage: string | null;
  currentAttempt: number;
  nextAttemptAt: Date | null;
  leaseOwner: string | null;
  leaseExpiresAt: Date | null;
  detectedLanguage: string | null;
  folderId: string | null;
};

export type VideoPersistenceWrite = Omit<
  VideoPersistenceRecord,
  "fileSizeBytes" | "durationSeconds"
> & {
  fileSizeBytes: bigint;
  durationSeconds: string | null;
};

export function toVideoEntity(row: VideoPersistenceRecord): Video {
  return Video.restore({
    id: row.id,
    userId: row.userId,
    originalFilename: row.originalFilename,
    title: row.title,
    description: row.description,
    fileSizeBytes: Number(row.fileSizeBytes),
    durationSeconds: toDuration(row.durationSeconds),
    containerFormat: row.containerFormat,
    storagePath: row.storagePath,
    thumbnailPath: row.thumbnailPath,
    thumbnailState: toThumbnailState(row.thumbnailState),
    status: toVideoStatus(row.status),
    failureReason: row.failureReason,
    uploadedAt: row.uploadedAt,
    updatedAt: row.updatedAt,
    currentStage: toStage(row.currentStage),
    currentAttempt: row.currentAttempt,
    nextAttemptAt: row.nextAttemptAt,
    leaseOwner: row.leaseOwner,
    leaseExpiresAt: row.leaseExpiresAt,
    detectedLanguage: row.detectedLanguage,
    folderId: row.folderId,
  });
}

export function toVideoPersistence(video: Video): VideoPersistenceWrite {
  return {
    id: video.id,
    userId: video.userId,
    originalFilename: video.originalFilename,
    title: video.title,
    description: video.description,
    fileSizeBytes: BigInt(video.fileSizeBytes),
    durationSeconds: video.durationSeconds === null ? null : video.durationSeconds.toFixed(3),
    containerFormat: video.containerFormat,
    storagePath: video.storagePath,
    thumbnailPath: video.thumbnailPath,
    thumbnailState: video.thumbnailState,
    status: video.status,
    failureReason: video.failureReason,
    uploadedAt: video.uploadedAt,
    updatedAt: video.updatedAt,
    currentStage: video.currentStage,
    currentAttempt: video.currentAttempt,
    nextAttemptAt: video.nextAttemptAt,
    leaseOwner: video.leaseOwner,
    leaseExpiresAt: video.leaseExpiresAt,
    detectedLanguage: video.detectedLanguage,
    folderId: video.folderId,
  };
}

function toDuration(value: DecimalLike | number | string | null): number | null {
  if (value === null) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}

function toThumbnailState(value: string): ThumbnailState {
  if (value === "ready" || value === "placeholder") return value;
  throw new Error(`Invalid thumbnail state "${value}". Expected ready or placeholder.`);
}

function toVideoStatus(value: string): VideoStatusValue {
  if (
    value === "validating" ||
    value === "transcribing" ||
    value === "summarizing" ||
    value === "ready" ||
    value === "failed"
  ) {
    return value;
  }
  throw new Error(`Invalid video status "${value}". Expected a supported video processing status.`);
}

function toStage(value: string | null): ProcessingStageValue | null {
  if (value === null) return null;
  if (value === "validate" || value === "transcribe" || value === "summarize" || value === "done") {
    return value;
  }
  throw new Error(`Invalid processing stage "${value}".`);
}
