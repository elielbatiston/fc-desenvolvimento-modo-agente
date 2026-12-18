import { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";

type TagRecord = {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

type PrismaTagDelegate = {
  findUnique(input: { where: { id: string } }): Promise<TagRecord | null>;
  findFirst(input: { where: { userId: string; name: string } }): Promise<TagRecord | null>;
  findMany(input: { where: Record<string, unknown> }): Promise<TagRecord[]>;
  upsert(input: {
    where: { id: string };
    create: TagRecord;
    update: { name: string; updatedAt: Date };
  }): Promise<TagRecord>;
  deleteMany(input: { where: { id: string } }): Promise<{ count: number }>;
};

export type PrismaTagClient = {
  tag: PrismaTagDelegate;
};

export class PrismaTagRepository implements TagRepository {
  constructor(private readonly prisma: PrismaTagClient) {}

  async findById(id: TagId): Promise<Tag | null> {
    const row = await this.prisma.tag.findUnique({ where: { id: id.value } });
    return row ? toEntity(row) : null;
  }

  async findByName(userId: string, name: string): Promise<Tag | null> {
    const row = await this.prisma.tag.findFirst({ where: { userId, name } });
    return row ? toEntity(row) : null;
  }

  async findByIds(userId: string, ids: string[]): Promise<Tag[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.tag.findMany({ where: { userId, id: { in: ids } } });
    return rows.map(toEntity);
  }

  async save(tag: Tag): Promise<void> {
    const row: TagRecord = {
      id: tag.id,
      userId: tag.userId,
      name: tag.name,
      createdAt: tag.createdAt,
      updatedAt: tag.updatedAt,
    };
    await this.prisma.tag.upsert({
      where: { id: row.id },
      create: row,
      update: { name: row.name, updatedAt: row.updatedAt },
    });
  }

  async delete(id: TagId): Promise<boolean> {
    const result = await this.prisma.tag.deleteMany({ where: { id: id.value } });
    return result.count > 0;
  }
}

function toEntity(row: TagRecord): Tag {
  return Tag.restore({
    id: row.id,
    userId: row.userId,
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
