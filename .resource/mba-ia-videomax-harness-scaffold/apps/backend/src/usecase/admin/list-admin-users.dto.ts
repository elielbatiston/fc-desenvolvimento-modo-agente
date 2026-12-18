import type { PageInput } from "@/domain/_shared/pagination";

export const ADMIN_USER_SORTABLE_COLUMNS = [
  "name",
  "email",
  "createdAt",
  "lastLoginAt",
  "videoCount",
  "status",
] as const;

export type AdminUserSortBy = (typeof ADMIN_USER_SORTABLE_COLUMNS)[number];
export type AdminUserSortDir = "asc" | "desc";

export const DEFAULT_ADMIN_USER_PAGE_SIZE = 50;
export const MIN_ADMIN_USER_PAGE_SIZE = 1;
export const MAX_ADMIN_USER_PAGE_SIZE = 200;

export type ListAdminUsersInput = PageInput & {
  actorId: string;
  actorIsAdmin: boolean;
  search?: string | null | undefined;
  sortBy?: string | null | undefined;
  sortDir?: string | null | undefined;
};

export type ListAdminUsersRow = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
  videoCount: number;
  status: "active" | "suspended";
  isAdmin: boolean;
};

export type ListAdminUsersOutput = {
  items: ListAdminUsersRow[];
  page: number;
  perPage: number;
  total: number;
};
