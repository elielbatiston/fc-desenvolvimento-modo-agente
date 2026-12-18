import { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";

type FolderPersistenceRecord = {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

type FolderPersistenceWrite = FolderPersistenceRecord;

type PrismaFolderDelegate = {
  findUnique(input: { where: { id: string } }): Promise<FolderPersistenceRecord | null>;
  findFirst(input: {
    where: { userId: string; name: { equals: string; mode: "insensitive" } };
  }): Promise<FolderPersistenceRecord | null>;
  upsert(input: {
    where: { id: string };
    create: FolderPersistenceWrite;
    update: Omit<FolderPersistenceWrite, "id" | "createdAt">;
  }): Promise<FolderPersistenceRecord>;
  deleteMany(input: { where: { id: string } }): Promise<{ count: number }>;
};

type PrismaVideoUpdateDelegate = {
  updateMany(input: {
    where: { folderId: string };
    data: { folderId: null };
  }): Promise<{ count: number }>;
};

type PrismaTransactionalClient = {
  folder: Pick<PrismaFolderDelegate, "deleteMany">;
  video: PrismaVideoUpdateDelegate;
};

export type PrismaFolderClient = {
  folder: PrismaFolderDelegate;
  video: PrismaVideoUpdateDelegate;
  $transaction<T>(handler: (tx: PrismaTransactionalClient) => Promise<T>): Promise<T>;
};

export class PrismaFolderRepository implements FolderRepository {
  constructor(private readonly prisma: PrismaFolderClient) {}

  async findById(id: FolderId): Promise<Folder | null> {
    const row = await this.prisma.folder.findUnique({ where: { id: id.value } });
    return row ? toFolderEntity(row) : null;
  }

  async findByOwnerAndNameLowercase(userId: string, nameLowercase: string): Promise<Folder | null> {
    const row = await this.prisma.folder.findFirst({
      where: { userId, name: { equals: nameLowercase, mode: "insensitive" } },
    });
    return row ? toFolderEntity(row) : null;
  }

  async save(folder: Folder): Promise<void> {
    const row = toFolderPersistence(folder);
    await this.prisma.folder.upsert({
      where: { id: row.id },
      create: row,
      update: { userId: row.userId, name: row.name, updatedAt: row.updatedAt },
    });
  }

  async deleteAndUnfileVideos(id: FolderId): Promise<boolean> {
    return await this.prisma.$transaction(async (tx) => {
      await tx.video.updateMany({ where: { folderId: id.value }, data: { folderId: null } });
      const result = await tx.folder.deleteMany({ where: { id: id.value } });
      return result.count > 0;
    });
  }
}

function toFolderEntity(row: FolderPersistenceRecord): Folder {
  return Folder.restore({
    id: row.id,
    userId: row.userId,
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

function toFolderPersistence(folder: Folder): FolderPersistenceWrite {
  return {
    id: folder.id,
    userId: folder.userId,
    name: folder.name,
    createdAt: folder.createdAt,
    updatedAt: folder.updatedAt,
  };
}
