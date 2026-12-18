import type { UserRepository } from "@/domain/user/user.repository";
import type { Email } from "@/domain/user/email.vo";
import type { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import { toUserEntity, toUserPersistence, type UserPersistenceRecord } from "./user.mapper";

type PrismaUserDelegate = {
  findUnique(input: { where: { id: string } | { email: string } }): Promise<UserPersistenceRecord | null>;
  upsert(input: {
    where: { id: string };
    create: UserPersistenceRecord;
    update: Omit<UserPersistenceRecord, "id" | "createdAt">;
  }): Promise<UserPersistenceRecord>;
  delete(input: { where: { id: string } }): Promise<UserPersistenceRecord>;
};

export type PrismaUserClient = {
  user: PrismaUserDelegate;
};

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaUserClient) {}

  async findById(id: UserId): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id: id.value } });
    return row ? toUserEntity(row) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.value } });
    return row ? toUserEntity(row) : null;
  }

  async save(user: User): Promise<void> {
    const row = toUserPersistence(user);
    await this.prisma.user.upsert({
      where: { id: row.id },
      create: row,
      update: {
        name: row.name,
        email: row.email,
        passwordHash: row.passwordHash,
        isAdmin: row.isAdmin,
        status: row.status,
        updatedAt: row.updatedAt,
        lastLoginAt: row.lastLoginAt,
      },
    });
  }

  async delete(id: UserId): Promise<void> {
    await this.prisma.user.delete({ where: { id: id.value } });
  }
}
