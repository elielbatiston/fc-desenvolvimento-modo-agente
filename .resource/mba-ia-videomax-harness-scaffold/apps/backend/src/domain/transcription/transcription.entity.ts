import { Id } from "@/domain/_shared/id.vo";
import { DetectedLanguage } from "./detected-language.vo";
import { EmptyTranscriptionError } from "./errors";
import { TranscriptionSegment } from "./transcription-segment.vo";

type CreateTranscriptionProps = {
  videoId: string;
  detectedLanguage: string | null;
  segments: { startSeconds: number; endSeconds: number; text: string }[];
};

type RestoreTranscriptionProps = {
  id: string;
  videoId: string;
  detectedLanguage: string | null;
  segments: { startSeconds: number; endSeconds: number; text: string }[];
  createdAt: Date;
  updatedAt: Date;
};

export class Transcription {
  private constructor(
    private readonly txId: string,
    private readonly video: string,
    private readonly language: DetectedLanguage | null,
    private readonly txSegments: TranscriptionSegment[],
    private readonly created: Date,
    private readonly updated: Date,
  ) {}

  static create(props: CreateTranscriptionProps): Transcription {
    const segments = buildSegments(props.segments);
    return new Transcription(
      Id.generateValue(),
      props.videoId,
      DetectedLanguage.fromOptional(props.detectedLanguage),
      segments,
      new Date(),
      new Date(),
    );
  }

  static restore(props: RestoreTranscriptionProps): Transcription {
    return new Transcription(
      props.id,
      props.videoId,
      DetectedLanguage.fromOptional(props.detectedLanguage),
      buildSegments(props.segments),
      props.createdAt,
      props.updatedAt,
    );
  }

  get id(): string {
    return this.txId;
  }

  get videoId(): string {
    return this.video;
  }

  get detectedLanguage(): string | null {
    return this.language?.value ?? null;
  }

  get segments(): TranscriptionSegment[] {
    return [...this.txSegments];
  }

  get createdAt(): Date {
    return this.created;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  toJSON(): never {
    throw new Error("Do not serialize Transcription directly. Use a transcription output DTO.");
  }
}

function buildSegments(
  raw: { startSeconds: number; endSeconds: number; text: string }[],
): TranscriptionSegment[] {
  if (raw.length === 0) throw new EmptyTranscriptionError();
  return raw.map((segment) => TranscriptionSegment.create(segment));
}
