import type { UserPreference } from "@/domain/user-preference/user-preference.entity";
import type { UserPreferenceRepository } from "@/domain/user-preference/user-preference.repository";
import {
  toUserPreferenceEntity,
  toUserPreferencePersistence,
  type UserPreferencePersistenceRecord,
  type UserPreferencePersistenceWrite,
} from "./user-preference.mapper";

type PrismaUserPreferenceDelegate = {
  findUnique(input: { where: { userId: string } }): Promise<UserPreferencePersistenceRecord | null>;
  upsert(input: {
    where: { userId: string };
    create: UserPreferencePersistenceWrite;
    update: Omit<UserPreferencePersistenceWrite, "userId" | "createdAt">;
  }): Promise<UserPreferencePersistenceRecord>;
};

export type PrismaUserPreferenceClient = {
  userPreference: PrismaUserPreferenceDelegate;
};

export class PrismaUserPreferenceRepository implements UserPreferenceRepository {
  constructor(private readonly prisma: PrismaUserPreferenceClient) {}

  async findByUser(userId: string): Promise<UserPreference | null> {
    const row = await this.prisma.userPreference.findUnique({ where: { userId } });
    return row ? toUserPreferenceEntity(row) : null;
  }

  async save(preference: UserPreference): Promise<void> {
    const row = toUserPreferencePersistence(preference);
    await this.prisma.userPreference.upsert({
      where: { userId: row.userId },
      create: row,
      update: {
        libraryViewMode: row.libraryViewMode,
        updatedAt: row.updatedAt,
      },
    });
  }
}
