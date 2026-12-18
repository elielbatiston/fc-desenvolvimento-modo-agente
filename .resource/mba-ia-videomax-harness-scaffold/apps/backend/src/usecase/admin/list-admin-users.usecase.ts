import type { AdminQueries, AdminUserRow } from "@/domain/admin/admin.queries";
import { AdminAccessDeniedError } from "@/domain/user/errors";
import {
  ADMIN_USER_SORTABLE_COLUMNS,
  DEFAULT_ADMIN_USER_PAGE_SIZE,
  MAX_ADMIN_USER_PAGE_SIZE,
  MIN_ADMIN_USER_PAGE_SIZE,
  type AdminUserSortBy,
  type AdminUserSortDir,
  type ListAdminUsersInput,
  type ListAdminUsersOutput,
  type ListAdminUsersRow,
} from "./list-admin-users.dto";

export class ListAdminUsersUseCase {
  constructor(private readonly queries: AdminQueries) {}

  async execute(input: ListAdminUsersInput): Promise<ListAdminUsersOutput> {
    if (!input.actorIsAdmin) throw new AdminAccessDeniedError();
    const sortBy = normalizeSortBy(input.sortBy);
    const sortDir = normalizeSortDir(input.sortDir);
    const search = (input.search ?? "").trim();
    const page = Math.max(1, Math.trunc(input.page) || 1);
    const pageSize = clampPageSize(input.pageSize);

    const result = await this.queries.listUsers({
      search,
      sortBy,
      sortDir,
      page,
      pageSize,
    });

    return {
      items: result.items.map(toListRow),
      page: result.page,
      perPage: result.pageSize,
      total: result.total,
    };
  }
}

function clampPageSize(input: number): number {
  const value = Math.trunc(input) || DEFAULT_ADMIN_USER_PAGE_SIZE;
  if (value < MIN_ADMIN_USER_PAGE_SIZE) return MIN_ADMIN_USER_PAGE_SIZE;
  if (value > MAX_ADMIN_USER_PAGE_SIZE) return MAX_ADMIN_USER_PAGE_SIZE;
  return value;
}

function normalizeSortBy(value: string | null | undefined): AdminUserSortBy {
  if (value && (ADMIN_USER_SORTABLE_COLUMNS as readonly string[]).includes(value)) {
    return value as AdminUserSortBy;
  }
  return "createdAt";
}

function normalizeSortDir(value: string | null | undefined): AdminUserSortDir {
  if (value === "asc" || value === "desc") return value;
  return "desc";
}

function toListRow(row: AdminUserRow): ListAdminUsersRow {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
    videoCount: row.videoCount,
    status: row.status,
    isAdmin: row.isAdmin,
  };
}
