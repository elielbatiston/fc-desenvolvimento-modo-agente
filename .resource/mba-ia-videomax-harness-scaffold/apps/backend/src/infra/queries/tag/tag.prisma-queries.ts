import type { TagListReadModel, TagQueries } from "@/domain/tag/tag.queries";

type TagRow = {
  id: string;
  name: string;
  _count: { videoTags: number };
};

type PrismaTagDelegate = {
  findMany(input: {
    where: { userId: string };
    orderBy: { name: "asc" };
    select: {
      id: true;
      name: true;
      _count: { select: { videoTags: true } };
    };
  }): Promise<TagRow[]>;
};

export type PrismaTagQueriesClient = {
  tag: PrismaTagDelegate;
};

export class PrismaTagQueries implements TagQueries {
  constructor(private readonly prisma: PrismaTagQueriesClient) {}

  async listForUserWithUsage(userId: string): Promise<TagListReadModel[]> {
    const rows = await this.prisma.tag.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        _count: { select: { videoTags: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      usageCount: row._count.videoTags,
    }));
  }
}
