import { z } from "zod";
import { Id } from "@/domain/_shared/id.vo";

const uuidSchema = z.string().uuid();

export class FolderId extends Id {
  private constructor(value: string) {
    super(value);
  }

  static generate(): FolderId {
    return new FolderId(Id.generateValue());
  }

  static from(value: string): FolderId {
    const parsed = uuidSchema.safeParse(value);
    if (!parsed.success) throw new Error(`Invalid folder id "${value}". Expected a UUID.`);
    return new FolderId(parsed.data);
  }
}
