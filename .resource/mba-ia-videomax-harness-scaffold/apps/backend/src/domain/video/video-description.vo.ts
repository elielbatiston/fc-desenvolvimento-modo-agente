import { z } from "zod";
import { VideoDescriptionTooLongError } from "./errors";

const descriptionSchema = z.string().trim().max(2000);

export class VideoDescription {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): VideoDescription {
    const parsed = descriptionSchema.safeParse(value);
    if (!parsed.success) throw new VideoDescriptionTooLongError(value);
    return new VideoDescription(parsed.data);
  }

  get value(): string {
    return this.rawValue;
  }
}
