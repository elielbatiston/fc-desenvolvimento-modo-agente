import { createHash, randomBytes } from "node:crypto";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { InvalidSessionTokenError } from "@/domain/session/errors";

export class NodeSessionTokenGateway implements SessionTokenGateway {
  generate(): string {
    return randomBytes(32).toString("base64url");
  }

  hash(token: string): string {
    if (token.trim().length === 0) throw new InvalidSessionTokenError(token);
    return createHash("sha256").update(token).digest("hex");
  }
}
