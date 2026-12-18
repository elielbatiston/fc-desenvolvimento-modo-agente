import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { MetricCard } from "@/components/admin/metric-card";
import { fetchAdminMetricsForCookie } from "@/lib/admin-api";

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const metrics = await fetchAdminMetricsForCookie(cookieStore.toString());
  if (!metrics) notFound();

  return (
    <>
      <AdminNav active="dashboard" />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Platform overview</h1>
          <p className="text-sm text-[var(--vm-ink-muted)]">
            Aggregate counts across every account and uploaded video.
          </p>
        </header>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MetricCard label="Total users" value={metrics.totalUsers} testId="metric-total-users" />
          <MetricCard label="Total videos" value={metrics.totalVideos} testId="metric-total-videos" />
        </section>
      </main>
    </>
  );
}
