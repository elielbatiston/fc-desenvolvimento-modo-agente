import { SessionId } from "./session-id.vo";
import { InvalidSessionTokenHashError } from "./errors";

type CreateSessionProps = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

type RestoreSessionProps = CreateSessionProps & {
  id: string;
  createdAt: Date;
  revokedAt: Date | null;
};

export class Session {
  private constructor(
    private readonly sessionId: SessionId,
    private readonly ownerId: string,
    private readonly sessionTokenHash: string,
    private readonly created: Date,
    private readonly expires: Date,
    private revoked: Date | null,
  ) {}

  static create(props: CreateSessionProps): Session {
    return new Session(
      SessionId.generate(),
      props.userId,
      validateTokenHash(props.tokenHash),
      new Date(),
      props.expiresAt,
      null,
    );
  }

  static restore(props: RestoreSessionProps): Session {
    return new Session(
      SessionId.from(props.id),
      props.userId,
      validateTokenHash(props.tokenHash),
      props.createdAt,
      props.expiresAt,
      props.revokedAt,
    );
  }

  revoke(at: Date): void {
    if (this.revoked) return;
    this.revoked = at;
  }

  isActive(now: Date): boolean {
    return !this.revoked && this.expires > now;
  }

  get id(): string {
    return this.sessionId.value;
  }

  get userId(): string {
    return this.ownerId;
  }

  get tokenHash(): string {
    return this.sessionTokenHash;
  }

  get createdAt(): Date {
    return this.created;
  }

  get expiresAt(): Date {
    return this.expires;
  }

  get revokedAt(): Date | null {
    return this.revoked;
  }

  toJSON(): never {
    throw new Error("Do not serialize Session directly. Use an auth output DTO.");
  }
}

function validateTokenHash(value: string): string {
  if (/^[a-f0-9]{64}$/i.test(value)) return value.toLowerCase();
  throw new InvalidSessionTokenHashError(value);
}
