import { getBackendBaseUrl } from "@/lib/backend";

export type AdminMetrics = {
  totalUsers: number;
  totalVideos: number;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
  videoCount: number;
  status: "active" | "suspended";
  isAdmin: boolean;
};

export type AdminUsersPage = {
  items: AdminUserRow[];
  page: number;
  perPage: number;
  total: number;
};

export type AdminUserListQuery = {
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  perPage?: number;
};

export type AdminError = { code: string; message: string };

export async function fetchAdminMetricsForCookie(cookie: string): Promise<AdminMetrics | null> {
  const response = await fetch(`${getBackendBaseUrl()}/api/admin/metrics`, {
    cache: "no-store",
    headers: { cookie },
  });
  if (!response.ok) return null;
  const body = (await response.json()) as unknown;
  return isAdminMetrics(body) ? body : null;
}

export async function fetchAdminUsersForCookie(
  cookie: string,
  query: AdminUserListQuery,
): Promise<AdminUsersPage | null> {
  const url = `${getBackendBaseUrl()}/api/admin/users${buildAdminUsersQueryString(query)}`;
  const response = await fetch(url, { cache: "no-store", headers: { cookie } });
  if (!response.ok) return null;
  const body = (await response.json()) as unknown;
  return isAdminUsersPage(body) ? body : null;
}

export function buildAdminUsersQueryString(query: AdminUserListQuery): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortDir) params.set("sortDir", query.sortDir);
  if (query.page) params.set("page", String(query.page));
  if (query.perPage) params.set("perPage", String(query.perPage));
  const string = params.toString();
  return string ? `?${string}` : "";
}

export async function suspendAdminUser(id: string): Promise<AdminError | null> {
  return adminAction(`/api/admin/users/${encodeURIComponent(id)}/suspend`, "POST");
}

export async function reactivateAdminUser(id: string): Promise<AdminError | null> {
  return adminAction(`/api/admin/users/${encodeURIComponent(id)}/reactivate`, "POST");
}

export async function deleteAdminUser(id: string, confirmEmail: string): Promise<AdminError | null> {
  const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmEmail }),
  });
  if (response.ok) return null;
  return parseError(response);
}

async function adminAction(path: string, method: "POST"): Promise<AdminError | null> {
  const response = await fetch(path, { method });
  if (response.ok) return null;
  return parseError(response);
}

async function parseError(response: Response): Promise<AdminError> {
  const fallback: AdminError = { code: "unexpected", message: "Action failed. Please retry." };
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown };
    return {
      code: typeof body.code === "string" ? body.code : fallback.code,
      message: typeof body.message === "string" ? body.message : fallback.message,
    };
  } catch {
    return fallback;
  }
}

function isAdminMetrics(value: unknown): value is AdminMetrics {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return typeof m["totalUsers"] === "number" && typeof m["totalVideos"] === "number";
}

function isAdminUsersPage(value: unknown): value is AdminUsersPage {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return (
    Array.isArray(p["items"]) &&
    typeof p["page"] === "number" &&
    typeof p["perPage"] === "number" &&
    typeof p["total"] === "number" &&
    p["items"].every(isAdminUserRow)
  );
}

function isAdminUserRow(value: unknown): value is AdminUserRow {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r["id"] === "string" &&
    typeof r["name"] === "string" &&
    typeof r["email"] === "string" &&
    typeof r["createdAt"] === "string" &&
    (r["lastLoginAt"] === null || typeof r["lastLoginAt"] === "string") &&
    typeof r["videoCount"] === "number" &&
    (r["status"] === "active" || r["status"] === "suspended") &&
    typeof r["isAdmin"] === "boolean"
  );
}
