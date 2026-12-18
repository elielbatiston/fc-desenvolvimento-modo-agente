import { AppError } from "@/domain/_shared/errors";

export class InvalidTranscriptionSegmentError extends AppError {
  readonly code = "invalid_transcription_segment";
  readonly status = 400;

  constructor(value: string, expectedShape: string) {
    super(`Invalid transcription segment "${value}". Expected ${expectedShape}.`);
  }
}

export class EmptyTranscriptionError extends AppError {
  readonly code = "empty_transcription";
  readonly status = 422;

  constructor() {
    super("Transcription must contain at least one segment.");
  }
}

export class InvalidDetectedLanguageError extends AppError {
  readonly code = "invalid_detected_language";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid detected language "${value}". Expected a 2-letter ISO 639-1 code.`);
  }
}
