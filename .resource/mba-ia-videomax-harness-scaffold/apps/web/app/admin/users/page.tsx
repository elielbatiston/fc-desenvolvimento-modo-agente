import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { UserSearchInput } from "@/components/admin/user-search-input";
import { UserTable } from "@/components/admin/user-table";
import { fetchAdminUsersForCookie } from "@/lib/admin-api";
import { requireAdminSession } from "@/lib/admin-guard";

const SORTABLE = new Set(["name", "email", "createdAt", "lastLoginAt", "videoCount", "status"]);

type AdminUsersPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = (await searchParams) ?? {};
  const session = await requireAdminSession();
  const search = readSingle(params, "search");
  const sortByRaw = readSingle(params, "sortBy");
  const sortDirRaw = readSingle(params, "sortDir");
  const pageRaw = readSingle(params, "page");
  const sortBy = SORTABLE.has(sortByRaw ?? "") ? (sortByRaw as "name") : "createdAt";
  const sortDir = sortDirRaw === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(pageRaw) || 1);

  const cookieStore = await cookies();
  const result = await fetchAdminUsersForCookie(cookieStore.toString(), {
    search: search ?? undefined,
    sortBy,
    sortDir,
    page,
  });
  if (!result) notFound();

  return (
    <>
      <AdminNav active="users" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Users</h1>
          <p className="text-sm text-[var(--vm-ink-muted)]">
            Audit accounts, suspend or reactivate access, and remove users.
          </p>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <UserSearchInput initialValue={search ?? ""} />
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--vm-ink-faint)]">
            Sorted by {sortBy} {sortDir}
          </span>
        </div>
        <UserTable
          rows={result.items}
          total={result.total}
          page={result.page}
          perPage={result.perPage}
          sortBy={sortBy}
          sortDir={sortDir}
          selfId={session.id}
        />
      </main>
    </>
  );
}

function readSingle(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  if (Array.isArray(value)) return value[0];
  return value;
}
