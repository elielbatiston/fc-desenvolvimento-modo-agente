import { z } from "zod";
import { InvalidVideoTitleError } from "./errors";

const titleSchema = z.string().trim().min(1).max(200);

export class VideoTitle {
  private constructor(private readonly rawValue: string) {}

  static create(value: string): VideoTitle {
    const parsed = titleSchema.safeParse(value);
    if (!parsed.success) throw new InvalidVideoTitleError(value);
    return new VideoTitle(parsed.data);
  }

  static fromFilename(filename: string): VideoTitle {
    const finalSegment = filename.split(/[\\/]/).pop() ?? filename;
    const withoutExtension = finalSegment.replace(/\.[^.]*$/, "").trim();
    return VideoTitle.create(withoutExtension.length > 0 ? withoutExtension : finalSegment);
  }

  get value(): string {
    return this.rawValue;
  }
}
