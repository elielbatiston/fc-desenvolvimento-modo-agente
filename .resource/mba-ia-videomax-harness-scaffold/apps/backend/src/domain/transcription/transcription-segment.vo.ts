import { InvalidTranscriptionSegmentError } from "./errors";

type SegmentProps = {
  startSeconds: number;
  endSeconds: number;
  text: string;
};

export class TranscriptionSegment {
  private constructor(
    private readonly startSec: number,
    private readonly endSec: number,
    private readonly content: string,
  ) {}

  static create(props: SegmentProps): TranscriptionSegment {
    if (typeof props.startSeconds !== "number" || !Number.isFinite(props.startSeconds) || props.startSeconds < 0) {
      throw new InvalidTranscriptionSegmentError(
        String(props.startSeconds),
        "non-negative finite startSeconds",
      );
    }
    if (typeof props.endSeconds !== "number" || !Number.isFinite(props.endSeconds) || props.endSeconds < props.startSeconds) {
      throw new InvalidTranscriptionSegmentError(
        String(props.endSeconds),
        "endSeconds >= startSeconds",
      );
    }
    const trimmed = props.text.trim();
    if (trimmed.length === 0) {
      throw new InvalidTranscriptionSegmentError(props.text, "non-empty text");
    }
    return new TranscriptionSegment(props.startSeconds, props.endSeconds, props.text);
  }

  get startSeconds(): number {
    return this.startSec;
  }

  get endSeconds(): number {
    return this.endSec;
  }

  get text(): string {
    return this.content;
  }
}
