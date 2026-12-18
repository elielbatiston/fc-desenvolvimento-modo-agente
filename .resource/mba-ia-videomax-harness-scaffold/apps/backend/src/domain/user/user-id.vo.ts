import { z } from "zod";
import { Id } from "@/domain/_shared/id.vo";

const uuidSchema = z.string().uuid();

export class UserId extends Id {
  private constructor(value: string) {
    super(value);
  }

  static generate(): UserId {
    return new UserId(Id.generateValue());
  }

  static from(value: string): UserId {
    const parsed = uuidSchema.safeParse(value);
    if (!parsed.success) {
      throw new Error(`Invalid user id "${value}". Expected a UUID.`);
    }
    return new UserId(parsed.data);
  }
}
