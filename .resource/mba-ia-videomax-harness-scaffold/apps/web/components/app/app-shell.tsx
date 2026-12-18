"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { FolderSidebar } from "@/components/library/folder-sidebar";
import { NotificationPanel } from "@/components/notifications/notification-panel";
import type { FolderSummary } from "@/lib/folders-api";
import type { VideoSummary } from "@/lib/videos-api";
import { LibraryMetricsProvider } from "./library-metrics-context";

type AppShellProps = {
  children: ReactNode;
  user: { id: string; name: string; email: string };
  videoCount: number;
  headerTitle?: string;
  headerBadge?: ReactNode;
  unfiledCount?: number;
  folders?: FolderSummary[];
};

export function AppShell({
  children,
  user,
  videoCount: initialVideoCount,
  headerTitle = "All videos",
  headerBadge,
  unfiledCount: initialUnfiledCount = 0,
  folders: initialFolders = [],
}: AppShellProps) {
  const [videoCount, setVideoCount] = useState(initialVideoCount);
  const [unfiledCount, setUnfiledCount] = useState(initialUnfiledCount);
  const [folders, setFolders] = useState<FolderSummary[]>(initialFolders);

  const adjustFolderCount = useCallback((folderId: string, delta: number) => {
    setFolders((current) =>
      current.map((folder) =>
        folder.id === folderId
          ? { ...folder, videoCount: Math.max(0, folder.videoCount + delta) }
          : folder,
      ),
    );
  }, []);

  const notifyVideoUploaded = useCallback(
    (video: VideoSummary) => {
      setVideoCount((current) => current + 1);
      if (video.folderId === null) {
        setUnfiledCount((current) => current + 1);
      } else {
        adjustFolderCount(video.folderId, 1);
      }
    },
    [adjustFolderCount],
  );

  const notifyVideoMoved = useCallback(
    (_videoId: string, prevFolderId: string | null, nextFolderId: string | null) => {
      if (prevFolderId === nextFolderId) return;
      if (prevFolderId === null) setUnfiledCount((current) => Math.max(0, current - 1));
      else adjustFolderCount(prevFolderId, -1);
      if (nextFolderId === null) setUnfiledCount((current) => current + 1);
      else adjustFolderCount(nextFolderId, 1);
    },
    [adjustFolderCount],
  );

  const notifyVideoDeleted = useCallback(
    (folderId: string | null) => {
      setVideoCount((current) => Math.max(0, current - 1));
      if (folderId === null) setUnfiledCount((current) => Math.max(0, current - 1));
      else adjustFolderCount(folderId, -1);
    },
    [adjustFolderCount],
  );

  const addFolder = useCallback((folder: FolderSummary) => {
    setFolders((current) => [...current, folder]);
  }, []);

  const updateFolder = useCallback((updated: FolderSummary) => {
    setFolders((current) =>
      current.map((folder) => (folder.id === updated.id ? updated : folder)),
    );
  }, []);

  const removeFolder = useCallback((folderId: string) => {
    setFolders((current) => current.filter((folder) => folder.id !== folderId));
  }, []);

  const badge = headerBadge === undefined ? (
    <span className="rounded border border-[var(--vm-line)] bg-[var(--vm-sunken)] px-2 py-1 font-mono text-[11px] text-[var(--vm-ink-muted)]">
      {videoCount}
    </span>
  ) : (
    headerBadge
  );
  return (
    <LibraryMetricsProvider
      notifyVideoUploaded={notifyVideoUploaded}
      notifyVideoMoved={notifyVideoMoved}
      notifyVideoDeleted={notifyVideoDeleted}
    >
    <main className="grid min-h-screen bg-[var(--vm-paper)] text-[var(--vm-ink)] lg:grid-cols-[232px_1fr]">
      <aside className="border-b border-[var(--vm-line)] bg-[var(--vm-panel)] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-[var(--vm-line)] px-4 py-4">
          <Link className="text-sm font-semibold" href="/">
            videomax<span className="text-[var(--vm-accent)]">.</span>
          </Link>
          <div className="lg:hidden">
            <LogoutButton />
          </div>
        </div>
        <FolderSidebar
          folders={folders}
          onFolderAdded={addFolder}
          onFolderRemoved={removeFolder}
          onFolderUpdated={updateFolder}
          totalVideos={videoCount}
          unfiledVideos={unfiledCount}
        />
        <div className="hidden border-t border-[var(--vm-line)] px-4 py-4 lg:block">
          <p className="truncate text-xs font-medium">{user.name}</p>
          <p className="mt-1 truncate font-mono text-[10px] text-[var(--vm-ink-faint)]">{user.email}</p>
        </div>
      </aside>
      <section className="min-w-0">
        <header className="flex min-h-16 items-center gap-3 border-b border-[var(--vm-line)] bg-[var(--vm-surface)] px-5 sm:px-6">
          <h1 className="text-lg font-semibold">{headerTitle}</h1>
          {badge}
          <div className="flex-1" />
          <div className="hidden lg:block">
            <LogoutButton />
          </div>
        </header>
        {children}
      </section>
      <NotificationPanel userId={user.id} />
    </main>
    </LibraryMetricsProvider>
  );
}
