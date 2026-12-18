import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AppShell } from "@/components/app/app-shell";
import { LibraryView } from "@/components/library/library-view";
import { listFoldersForCookie } from "@/lib/folders-api";
import { getPreferencesForCookie } from "@/lib/preferences-api";
import { getCurrentSession } from "@/lib/session";
import { listTagsForCookie } from "@/lib/tags-api";
import { listVideosForCookie } from "@/lib/videos-api";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AppPage({ searchParams }: { searchParams?: SearchParams }) {
  const session = await getCurrentSession();
  if (!session.authenticated) redirect("/login");

  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  const params = (await searchParams) ?? {};
  const folderParam = firstParam(params["folder"]);
  const tagIds = parseTagsParam(firstParam(params["tags"]));
  const filters = {
    ...(folderParam !== undefined ? { folderId: folderParam } : {}),
    ...(tagIds.length > 0 ? { tagIds } : {}),
  };

  const [allVideos, filteredVideos, preferences, folders, tags] = await Promise.all([
    listVideosForCookie(cookie),
    folderParam !== undefined || tagIds.length > 0
      ? listVideosForCookie(cookie, "recent", filters)
      : Promise.resolve(null),
    getPreferencesForCookie(cookie),
    listFoldersForCookie(cookie),
    listTagsForCookie(cookie),
  ]);

  const videos = filteredVideos ?? allVideos;
  const unfiledCount = allVideos.filter((video) => video.folderId === null).length;

  return (
    <AppShell
      folders={folders}
      unfiledCount={unfiledCount}
      user={session.user}
      videoCount={allVideos.length}
    >
      <LibraryView
        initialFolders={folders}
        initialTags={tags}
        initialVideos={videos}
        initialViewMode={preferences.libraryViewMode}
      />
    </AppShell>
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseTagsParam(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
