import { z } from "zod";
import { InvalidVideoStatusError } from "./errors";

export type VideoStatusValue = "validating" | "transcribing" | "summarizing" | "ready" | "failed";

const statusSchema = z.enum(["validating", "transcribing", "summarizing", "ready", "failed"]);

export class VideoStatus {
  private constructor(private readonly rawValue: VideoStatusValue) {}

  static create(value: string): VideoStatus {
    const parsed = statusSchema.safeParse(value);
    if (!parsed.success) throw new InvalidVideoStatusError(value);
    return new VideoStatus(parsed.data);
  }

  static validating(): VideoStatus {
    return new VideoStatus("validating");
  }

  static transcribing(): VideoStatus {
    return new VideoStatus("transcribing");
  }

  static summarizing(): VideoStatus {
    return new VideoStatus("summarizing");
  }

  static ready(): VideoStatus {
    return new VideoStatus("ready");
  }

  static failed(): VideoStatus {
    return new VideoStatus("failed");
  }

  get value(): VideoStatusValue {
    return this.rawValue;
  }

  equals(other: VideoStatus): boolean {
    return this.rawValue === other.rawValue;
  }
}
