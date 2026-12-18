import { z } from "zod";
import { Id } from "@/domain/_shared/id.vo";

const uuidSchema = z.string().uuid();

export class SessionId extends Id {
  private constructor(value: string) {
    super(value);
  }

  static generate(): SessionId {
    return new SessionId(Id.generateValue());
  }

  static from(value: string): SessionId {
    const parsed = uuidSchema.safeParse(value);
    if (!parsed.success) {
      throw new Error(`Invalid session id "${value}". Expected a UUID.`);
    }
    return new SessionId(parsed.data);
  }
}
