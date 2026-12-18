import Link from "next/link";

type AdminNavProps = {
  active: "dashboard" | "users";
};

export function AdminNav({ active }: AdminNavProps) {
  const links: { href: string; label: string; key: AdminNavProps["active"] }[] = [
    { href: "/admin", label: "Dashboard", key: "dashboard" },
    { href: "/admin/users", label: "Users", key: "users" },
  ];

  return (
    <nav
      aria-label="Admin"
      className="flex items-center gap-2 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-6 py-3"
    >
      <span className="font-mono text-xs uppercase tracking-wider text-[var(--vm-ink-faint)]">
        videomax
      </span>
      <span className="font-mono text-xs uppercase tracking-wider text-[var(--vm-accent-ink)]">
        / admin
      </span>
      <div className="flex-1" />
      <div className="flex items-center gap-1">
        {links.map((link) => (
          <Link
            key={link.key}
            href={link.href}
            data-active={link.key === active ? "true" : "false"}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-[var(--vm-ink-muted)] transition data-[active=true]:bg-[var(--vm-accent-low)] data-[active=true]:text-[var(--vm-accent-ink)] hover:text-[var(--vm-ink)]"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
