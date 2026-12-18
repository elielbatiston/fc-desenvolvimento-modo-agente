import { Session } from "@/domain/session/session.entity";

export type SessionPersistenceRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
};

export function toSessionEntity(row: SessionPersistenceRecord): Session {
  return Session.restore({
    id: row.id,
    userId: row.userId,
    tokenHash: row.tokenHash,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
  });
}

export function toSessionPersistence(session: Session): SessionPersistenceRecord {
  return {
    id: session.id,
    userId: session.userId,
    tokenHash: session.tokenHash,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    revokedAt: session.revokedAt,
  };
}
