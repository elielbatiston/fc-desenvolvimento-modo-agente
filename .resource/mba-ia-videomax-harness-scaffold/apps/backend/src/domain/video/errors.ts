import { AppError } from "@/domain/_shared/errors";

const ACCEPTED_VIDEO_FORMAT_LABELS = "MP4, MOV, MKV, WEBM, AVI";

export class UnsupportedVideoFormatError extends AppError {
  readonly code = "unsupported_video_format";
  readonly status = 415;

  constructor(value: string) {
    super(
      `Unsupported video format "${normalizeOffendingFormat(value)}". Expected one of: ${ACCEPTED_VIDEO_FORMAT_LABELS}.`,
    );
  }
}

export class VideoFileTooLargeError extends AppError {
  readonly code = "video_file_too_large";
  readonly status = 413;

  constructor() {
    super("Files must be at most 2GB");
  }
}

export class VideoDurationTooLongError extends AppError {
  readonly code = "video_duration_too_long";
  readonly status = 422;

  constructor() {
    super("Videos must be at most 2 hours long");
  }
}

export class DiskWriteFailedError extends AppError {
  readonly code = "disk_write_failed";
  readonly status = 507;

  constructor() {
    super("Upload failed - please try again");
  }
}

export class MediaProbeFailedError extends AppError {
  readonly code = "media_probe_failed";
  readonly status = 422;

  constructor(value: string) {
    super(`Media probe failed for "${value}". Expected a readable supported video file.`);
  }
}

export class InvalidVideoTitleError extends AppError {
  readonly code = "invalid_video_title";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid video title "${value}". Expected 1 to 200 non-empty characters.`);
  }
}

export class VideoDescriptionTooLongError extends AppError {
  readonly code = "video_description_too_long";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid video description length ${value.trim().length}. Expected at most 2000 characters.`);
  }
}

export class VideoNotFoundError extends AppError {
  readonly code = "video_not_found";
  readonly status = 404;

  constructor(value: string) {
    super(`Video "${value}" was not found. Expected an existing video owned by the authenticated user.`);
  }
}

export class VideoNotFailedError extends AppError {
  readonly code = "video_not_failed";
  readonly status = 409;

  constructor(videoId: string, status: string) {
    super(`Video "${videoId}" has status "${status}". Expected failed status before retry.`);
  }
}

export class InvalidVideoStatusError extends AppError {
  readonly code = "invalid_video_status";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid video status "${value}". Expected a supported video processing status.`);
  }
}

export class InvalidProcessingStageError extends AppError {
  readonly code = "invalid_processing_stage";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid processing stage "${value}". Expected one of: validate, transcribe, summarize, done.`);
  }
}

export class InvalidStageTransitionError extends AppError {
  readonly code = "invalid_stage_transition";
  readonly status = 409;

  constructor(from: string, to: string) {
    super(`Invalid stage transition from "${from}" to "${to}". Expected the next stage of the pipeline.`);
  }
}

export class VideoFileMissingError extends AppError {
  readonly code = "video_not_found";
  readonly status = 404;

  constructor(value: string) {
    super(`Video file "${value}" was not found on disk. Expected the original to be readable from storage.`);
  }
}

export class RangeNotSatisfiableError extends AppError {
  readonly code = "range_not_satisfiable";
  readonly status = 416;

  constructor(value: string) {
    super(`Invalid Range header "${value}". Expected a single byte range like "bytes=start-end".`);
  }
}

export class TranscriptionServiceUnavailableError extends AppError {
  readonly code = "transcription_service_unavailable";
  readonly status = 503;

  constructor(detail?: string) {
    super(detail ? `Transcription service unavailable: ${detail}` : "Transcription service unavailable");
  }
}

export class SummaryGenerationFailedError extends AppError {
  readonly code = "summary_generation_failed";
  readonly status = 503;

  constructor(detail?: string) {
    super(detail ? `Summary generation failed: ${detail}` : "Summary generation failed");
  }
}

export class AudioExtractionFailedError extends AppError {
  readonly code = "audio_extraction_failed";
  readonly status = 422;

  constructor(value: string) {
    super(`Invalid or unreadable file (${value})`);
  }
}

function normalizeOffendingFormat(value: string): string {
  return value.trim().replace(/^\./, "").toLowerCase();
}
