import type { FolderListReadModel, FolderQueries } from "@/domain/folder/folder.queries";

type FolderListRecord = {
  id: string;
  name: string;
  _count: { videos: number };
};

type PrismaFolderListDelegate = {
  findMany(input: {
    where: { userId: string };
    select: { id: true; name: true; _count: { select: { videos: true } } };
  }): Promise<FolderListRecord[]>;
};

export type PrismaFolderQueriesClient = {
  folder: PrismaFolderListDelegate;
};

export class PrismaFolderQueries implements FolderQueries {
  constructor(private readonly prisma: PrismaFolderQueriesClient) {}

  async listByOwner(userId: string): Promise<FolderListReadModel[]> {
    const rows = await this.prisma.folder.findMany({
      where: { userId },
      select: { id: true, name: true, _count: { select: { videos: true } } },
    });
    return rows
      .map((row) => ({
        id: row.id,
        name: row.name,
        videoCount: row._count.videos,
      }))
      .sort((left, right) => left.name.toLowerCase().localeCompare(right.name.toLowerCase()));
  }
}
