import { z } from "zod";
import { Id } from "@/domain/_shared/id.vo";

const uuidSchema = z.string().uuid();

export class VideoId extends Id {
  private constructor(value: string) {
    super(value);
  }

  static generate(): VideoId {
    return new VideoId(Id.generateValue());
  }

  static from(value: string): VideoId {
    const parsed = uuidSchema.safeParse(value);
    if (!parsed.success) throw new Error(`Invalid video id "${value}". Expected a UUID.`);
    return new VideoId(parsed.data);
  }
}
