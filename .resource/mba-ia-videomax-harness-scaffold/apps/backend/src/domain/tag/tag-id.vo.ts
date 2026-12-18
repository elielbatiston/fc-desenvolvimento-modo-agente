import { z } from "zod";
import { Id } from "@/domain/_shared/id.vo";

const uuidSchema = z.string().uuid();

export class TagId extends Id {
  private constructor(value: string) {
    super(value);
  }

  static generate(): TagId {
    return new TagId(Id.generateValue());
  }

  static from(value: string): TagId {
    const parsed = uuidSchema.safeParse(value);
    if (!parsed.success) throw new Error(`Invalid tag id "${value}". Expected a UUID.`);
    return new TagId(parsed.data);
  }
}
