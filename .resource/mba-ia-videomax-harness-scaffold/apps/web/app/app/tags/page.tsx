import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AppShell } from "@/components/app/app-shell";
import { ManageTagsList } from "@/components/tags/manage-tags-list";
import { listFoldersForCookie } from "@/lib/folders-api";
import { getCurrentSession } from "@/lib/session";
import { listTagsForCookie } from "@/lib/tags-api";
import { listVideosForCookie } from "@/lib/videos-api";

export default async function ManageTagsPage() {
  const session = await getCurrentSession();
  if (!session.authenticated) redirect("/login");
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  const [tags, folders, videos] = await Promise.all([
    listTagsForCookie(cookie),
    listFoldersForCookie(cookie),
    listVideosForCookie(cookie),
  ]);
  const unfiledCount = videos.filter((video) => video.folderId === null).length;

  return (
    <AppShell
      folders={folders}
      unfiledCount={unfiledCount}
      user={session.user}
      videoCount={videos.length}
    >
      <section className="min-w-0">
        <header className="flex flex-wrap items-center gap-3 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-5 py-3 sm:px-6">
          <h1 className="text-base font-semibold text-[var(--vm-ink)]">Manage tags</h1>
          <a
            className="ml-auto rounded-md border border-[var(--vm-line)] px-4 py-2 text-sm text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
            href="/app"
          >
            Back to library
          </a>
        </header>
        <ManageTagsList initialTags={tags} />
      </section>
    </AppShell>
  );
}
