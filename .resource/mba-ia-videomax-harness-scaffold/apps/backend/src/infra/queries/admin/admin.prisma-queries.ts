import type {
  AdminMetrics,
  AdminQueries,
  AdminUserListInput,
  AdminUserListPage,
  AdminUserRow,
  AdminUserSummary,
  AdminUserVideoArtifact,
} from "@/domain/admin/admin.queries";

type PrismaUserListRow = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  status: string;
  createdAt: Date;
  lastLoginAt: Date | null;
  _count: { videos: number };
};

type PrismaUserSummaryRow = {
  id: string;
  email: string;
  isAdmin: boolean;
  status: string;
};

type PrismaUserDelegate = {
  count(input?: { where?: Record<string, unknown> }): Promise<number>;
  findMany(input: {
    where?: Record<string, unknown>;
    orderBy?: Record<string, "asc" | "desc"> | { _count: { videos: "asc" | "desc" } };
    skip?: number;
    take?: number;
    select: {
      id: true;
      name: true;
      email: true;
      isAdmin: true;
      status: true;
      createdAt: true;
      lastLoginAt: true;
      _count: { select: { videos: true } };
    };
  }): Promise<PrismaUserListRow[]>;
  findUnique(input: {
    where: { id: string };
    select: { id: true; email: true; isAdmin: true; status: true };
  }): Promise<PrismaUserSummaryRow | null>;
};

type PrismaVideoListDelegate = {
  count(): Promise<number>;
  findMany(input: {
    where: { userId: string };
    select: { id: true; storagePath: true; thumbnailPath: true };
  }): Promise<{ id: string; storagePath: string; thumbnailPath: string | null }[]>;
};

export type PrismaAdminQueriesClient = {
  user: PrismaUserDelegate;
  video: PrismaVideoListDelegate;
};

export class PrismaAdminQueries implements AdminQueries {
  constructor(private readonly prisma: PrismaAdminQueriesClient) {}

  async getMetrics(): Promise<AdminMetrics> {
    const [totalUsers, totalVideos] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.video.count(),
    ]);
    return { totalUsers, totalVideos };
  }

  async listUsers(input: AdminUserListInput): Promise<AdminUserListPage> {
    const where = buildWhere(input.search);
    const orderBy = buildOrderBy(input.sortBy, input.sortDir);
    const findManyArgs = {
      orderBy,
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: {
        id: true as const,
        name: true as const,
        email: true as const,
        isAdmin: true as const,
        status: true as const,
        createdAt: true as const,
        lastLoginAt: true as const,
        _count: { select: { videos: true as const } },
      },
      ...(where ? { where } : {}),
    };
    const countArgs = where ? { where } : {};
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany(findManyArgs),
      this.prisma.user.count(countArgs),
    ]);
    return {
      items: rows.map(toRow),
      page: input.page,
      pageSize: input.pageSize,
      total,
    };
  }

  async findUserSummaryById(id: string): Promise<AdminUserSummary | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, isAdmin: true, status: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      isAdmin: row.isAdmin,
      status: toStatus(row.status),
    };
  }

  async countActiveAdminsExcluding(id: string): Promise<number> {
    return this.prisma.user.count({
      where: { isAdmin: true, status: "active", NOT: { id } },
    });
  }

  async listVideoArtifactsByOwner(userId: string): Promise<AdminUserVideoArtifact[]> {
    const rows = await this.prisma.video.findMany({
      where: { userId },
      select: { id: true, storagePath: true, thumbnailPath: true },
    });
    return rows.map((row) => ({
      videoId: row.id,
      storagePath: row.storagePath,
      thumbnailPath: row.thumbnailPath,
    }));
  }
}

function buildWhere(search: string): Record<string, unknown> | undefined {
  if (!search) return undefined;
  return {
    OR: [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ],
  };
}

function buildOrderBy(
  sortBy: AdminUserListInput["sortBy"],
  sortDir: AdminUserListInput["sortDir"],
): Record<string, "asc" | "desc"> | { _count: { videos: "asc" | "desc" } } {
  if (sortBy === "videoCount") return { _count: { videos: sortDir } };
  return { [sortBy]: sortDir };
}

function toRow(row: PrismaUserListRow): AdminUserRow {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt,
    videoCount: row._count.videos,
    status: toStatus(row.status),
    isAdmin: row.isAdmin,
  };
}

function toStatus(value: string): "active" | "suspended" {
  if (value === "active" || value === "suspended") return value;
  throw new Error(`Invalid user status "${value}". Expected active or suspended.`);
}
