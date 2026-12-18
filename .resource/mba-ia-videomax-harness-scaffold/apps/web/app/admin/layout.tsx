import { requireAdminSession } from "@/lib/admin-guard";
import type { ReactNode } from "react";
import { NotificationPanel } from "@/components/notifications/notification-panel";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdminSession();
  return (
    <div className="flex min-h-screen flex-col bg-[var(--vm-paper)] text-[var(--vm-ink)]">
      {children}
      <NotificationPanel userId={admin.id} />
    </div>
  );
}
