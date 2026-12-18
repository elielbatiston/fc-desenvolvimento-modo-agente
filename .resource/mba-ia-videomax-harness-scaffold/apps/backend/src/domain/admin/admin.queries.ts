export type AdminUserSortBy =
  | "name"
  | "email"
  | "createdAt"
  | "lastLoginAt"
  | "videoCount"
  | "status";

export type AdminUserSortDir = "asc" | "desc";

export type AdminUserListInput = {
  search: string;
  sortBy: AdminUserSortBy;
  sortDir: AdminUserSortDir;
  page: number;
  pageSize: number;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  lastLoginAt: Date | null;
  videoCount: number;
  status: "active" | "suspended";
  isAdmin: boolean;
};

export type AdminUserListPage = {
  items: AdminUserRow[];
  page: number;
  pageSize: number;
  total: number;
};

export type AdminMetrics = {
  totalUsers: number;
  totalVideos: number;
};

export type AdminUserSummary = {
  id: string;
  email: string;
  isAdmin: boolean;
  status: "active" | "suspended";
};

export type AdminUserVideoArtifact = {
  videoId: string;
  storagePath: string;
  thumbnailPath: string | null;
};

export interface AdminQueries {
  getMetrics(): Promise<AdminMetrics>;
  listUsers(input: AdminUserListInput): Promise<AdminUserListPage>;
  findUserSummaryById(id: string): Promise<AdminUserSummary | null>;
  countActiveAdminsExcluding(id: string): Promise<number>;
  listVideoArtifactsByOwner(userId: string): Promise<AdminUserVideoArtifact[]>;
}
