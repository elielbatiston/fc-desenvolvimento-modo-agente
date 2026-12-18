import type {
  AdminMetrics,
  AdminQueries,
  AdminUserListInput,
  AdminUserListPage,
  AdminUserRow,
  AdminUserSummary,
  AdminUserVideoArtifact,
} from "@/domain/admin/admin.queries";
import type { InMemoryUserRepository } from "@/infra/repository/user/user.in-memory-repository";
import type { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";

export class InMemoryAdminQueries implements AdminQueries {
  constructor(
    private readonly users: InMemoryUserRepository,
    private readonly videos: InMemoryVideoRepository,
  ) {}

  getMetrics(): Promise<AdminMetrics> {
    return Promise.resolve({
      totalUsers: this.users.all().length,
      totalVideos: this.videos.all().length,
    });
  }

  listUsers(input: AdminUserListInput): Promise<AdminUserListPage> {
    const allRows = this.users.all().map((user) => this.toRow(user));
    const filtered = filterBySearch(allRows, input.search);
    const sorted = sortRows(filtered, input.sortBy, input.sortDir);
    const offset = (input.page - 1) * input.pageSize;
    const paged = sorted.slice(offset, offset + input.pageSize);
    return Promise.resolve({
      items: paged,
      page: input.page,
      pageSize: input.pageSize,
      total: filtered.length,
    });
  }

  findUserSummaryById(id: string): Promise<AdminUserSummary | null> {
    const user = this.users.all().find((candidate) => candidate.id === id);
    if (!user) return Promise.resolve(null);
    return Promise.resolve({
      id: user.id,
      email: user.email,
      isAdmin: user.isAdmin,
      status: user.status,
    });
  }

  countActiveAdminsExcluding(id: string): Promise<number> {
    const remaining = this.users
      .all()
      .filter((user) => user.id !== id && user.isAdmin && user.status === "active").length;
    return Promise.resolve(remaining);
  }

  listVideoArtifactsByOwner(userId: string): Promise<AdminUserVideoArtifact[]> {
    const owned = this.videos.all().filter((video) => video.userId === userId);
    return Promise.resolve(
      owned.map((video) => ({
        videoId: video.id,
        storagePath: video.storagePath,
        thumbnailPath: video.thumbnailPath,
      })),
    );
  }

  private toRow(user: ReturnType<InMemoryUserRepository["all"]>[number]): AdminUserRow {
    const videoCount = this.videos.all().filter((video) => video.userId === user.id).length;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      videoCount,
      status: user.status,
      isAdmin: user.isAdmin,
    };
  }
}

function filterBySearch(rows: AdminUserRow[], search: string): AdminUserRow[] {
  if (!search) return rows;
  const needle = search.toLowerCase();
  return rows.filter(
    (row) => row.name.toLowerCase().includes(needle) || row.email.toLowerCase().includes(needle),
  );
}

function sortRows(
  rows: AdminUserRow[],
  sortBy: AdminUserListInput["sortBy"],
  sortDir: AdminUserListInput["sortDir"],
): AdminUserRow[] {
  const factor = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((left, right) => factor * compareRows(left, right, sortBy));
}

function compareRows(
  left: AdminUserRow,
  right: AdminUserRow,
  sortBy: AdminUserListInput["sortBy"],
): number {
  if (sortBy === "name") return collator.compare(left.name, right.name);
  if (sortBy === "email") return collator.compare(left.email, right.email);
  if (sortBy === "videoCount") return left.videoCount - right.videoCount;
  if (sortBy === "status") return collator.compare(left.status, right.status);
  if (sortBy === "lastLoginAt") return compareNullable(left.lastLoginAt, right.lastLoginAt);
  return left.createdAt.getTime() - right.createdAt.getTime();
}

const collator = new Intl.Collator("en", { sensitivity: "base" });

function compareNullable(left: Date | null, right: Date | null): number {
  if (left === null && right === null) return 0;
  if (left === null) return -1;
  if (right === null) return 1;
  return left.getTime() - right.getTime();
}
