"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { AdminUserRow } from "@/lib/admin-api";
import { UserRowMenu } from "./user-row-menu";

type SortDir = "asc" | "desc";

type SortableColumn = {
  key: "name" | "email" | "createdAt" | "lastLoginAt" | "videoCount" | "status";
  label: string;
  align?: "right";
};

const COLUMNS: SortableColumn[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "createdAt", label: "Registered" },
  { key: "lastLoginAt", label: "Last login" },
  { key: "videoCount", label: "Videos", align: "right" },
  { key: "status", label: "Status" },
];

type UserTableProps = {
  rows: AdminUserRow[];
  total: number;
  page: number;
  perPage: number;
  sortBy: SortableColumn["key"];
  sortDir: SortDir;
  selfId: string;
};

export function UserTable({
  rows,
  total,
  page,
  perPage,
  sortBy,
  sortDir,
  selfId,
}: UserTableProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  function buildSortHref(column: SortableColumn["key"]): string {
    const params = new URLSearchParams(searchParams.toString());
    const nextDir = sortBy === column && sortDir === "asc" ? "desc" : "asc";
    params.set("sortBy", column);
    params.set("sortDir", nextDir);
    params.delete("page");
    return `${pathname}?${params.toString()}`;
  }

  function buildPageHref(target: number): string {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(target));
    return `${pathname}?${params.toString()}`;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-lg border border-[var(--vm-line)]">
        <table className="w-full divide-y divide-[var(--vm-line)] text-sm">
          <thead className="bg-[var(--vm-surface)] text-left font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--vm-ink-faint)]">
            <tr>
              {COLUMNS.map((column) => {
                const active = sortBy === column.key;
                const indicator = active ? (sortDir === "asc" ? "▲" : "▼") : "";
                return (
                  <th key={column.key} className="px-4 py-3" align={column.align}>
                    <Link
                      href={buildSortHref(column.key)}
                      data-testid={`sort-${column.key}`}
                      data-active={active ? "true" : "false"}
                      className="inline-flex items-center gap-1 text-[var(--vm-ink-muted)] data-[active=true]:text-[var(--vm-accent-ink)] hover:text-[var(--vm-ink)]"
                    >
                      {column.label}
                      {indicator && <span className="text-[10px]">{indicator}</span>}
                    </Link>
                  </th>
                );
              })}
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--vm-line)] bg-[var(--vm-paper)]">
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-center text-sm text-[var(--vm-ink-muted)]" colSpan={COLUMNS.length + 1}>
                  No users found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} data-testid={`user-row-${row.email}`}>
                  <td className="px-4 py-3 text-[var(--vm-ink)]">{row.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--vm-ink-muted)]">
                    {row.email}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--vm-ink-muted)]">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--vm-ink-muted)]">
                    {row.lastLoginAt ? formatDate(row.lastLoginAt) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-[var(--vm-ink)]">
                    {row.videoCount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} isAdmin={row.isAdmin} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <UserRowMenu user={row} selfId={selfId} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <footer className="flex items-center justify-between text-xs text-[var(--vm-ink-muted)]">
        <span data-testid="user-table-total">
          {total} {total === 1 ? "user" : "users"} · page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <PageLink
            disabled={page <= 1}
            href={buildPageHref(page - 1)}
            label="Previous"
            testId="page-prev"
          />
          <PageLink
            disabled={page >= totalPages}
            href={buildPageHref(page + 1)}
            label="Next"
            testId="page-next"
          />
        </div>
      </footer>
    </div>
  );
}

function StatusBadge({ status, isAdmin }: { status: AdminUserRow["status"]; isAdmin: boolean }) {
  const tone =
    status === "active"
      ? "border-[var(--vm-ok)] bg-[var(--vm-ok-bg)] text-[var(--vm-ok)]"
      : "border-[var(--vm-error)] bg-[var(--vm-error-bg)] text-[var(--vm-error)]";
  return (
    <div className="flex items-center gap-1">
      <span
        data-testid={`status-${status}`}
        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${tone}`}
      >
        {status}
      </span>
      {isAdmin && (
        <span className="rounded-md border border-[var(--vm-accent)] bg-[var(--vm-accent-low)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--vm-accent-ink)]">
          admin
        </span>
      )}
    </div>
  );
}

function PageLink({
  href,
  disabled,
  label,
  testId,
}: {
  href: string;
  disabled: boolean;
  label: string;
  testId: string;
}) {
  if (disabled) {
    return (
      <span
        aria-disabled="true"
        data-testid={testId}
        className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--vm-ink-faint)] opacity-60"
      >
        {label}
      </span>
    );
  }
  return (
    <Link
      href={href}
      data-testid={testId}
      className="rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]"
    >
      {label}
    </Link>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 10);
}
