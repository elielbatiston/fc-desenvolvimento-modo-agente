import type { Session } from "@/domain/session/session.entity";
import type { SessionId } from "@/domain/session/session-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import {
  toSessionEntity,
  toSessionPersistence,
  type SessionPersistenceRecord,
} from "./session.mapper";

type PrismaSessionDelegate = {
  findUnique(input: {
    where: { id: string } | { tokenHash: string };
  }): Promise<SessionPersistenceRecord | null>;
  upsert(input: {
    where: { id: string };
    create: SessionPersistenceRecord;
    update: Omit<SessionPersistenceRecord, "id" | "createdAt">;
  }): Promise<SessionPersistenceRecord>;
  delete(input: { where: { id: string } }): Promise<SessionPersistenceRecord>;
  deleteMany(input: { where: { userId: string } }): Promise<{ count: number }>;
};

export type PrismaSessionClient = {
  session: PrismaSessionDelegate;
};

export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaSessionClient) {}

  async findById(id: SessionId): Promise<Session | null> {
    const row = await this.prisma.session.findUnique({ where: { id: id.value } });
    return row ? toSessionEntity(row) : null;
  }

  async findByTokenHash(tokenHash: string): Promise<Session | null> {
    const row = await this.prisma.session.findUnique({ where: { tokenHash } });
    return row ? toSessionEntity(row) : null;
  }

  async save(session: Session): Promise<void> {
    const row = toSessionPersistence(session);
    await this.prisma.session.upsert({
      where: { id: row.id },
      create: row,
      update: {
        userId: row.userId,
        tokenHash: row.tokenHash,
        expiresAt: row.expiresAt,
        revokedAt: row.revokedAt,
      },
    });
  }

  async delete(id: SessionId): Promise<void> {
    await this.prisma.session.delete({ where: { id: id.value } });
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userId } });
  }
}
