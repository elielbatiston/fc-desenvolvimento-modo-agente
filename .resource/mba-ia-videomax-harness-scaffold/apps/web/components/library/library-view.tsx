"use client";

import { type SyntheticEvent, useEffect, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useLibraryMetrics } from "@/components/app/library-metrics-context";
import { UploadPanel } from "@/components/upload/upload-panel";
import { UNFILED_FOLDER_PARAM, type FolderSummary } from "@/lib/folders-api";
import type { LibraryViewMode } from "@/lib/preferences-api";
import { updateLibraryViewMode } from "@/lib/preferences-api";
import type { TagSummary } from "@/lib/tags-api";
import { listTags } from "@/lib/tags-api";
import type { VideoSort, VideoSummary } from "@/lib/videos-api";
import { listVideos, retryVideo } from "@/lib/videos-api";
import { DeleteVideoDialog } from "./delete-video-dialog";
import { EditDescriptionDialog } from "./edit-description-dialog";
import { EditTagsDialog } from "./edit-tags-dialog";
import { EmptyFolder } from "./empty-folder";
import { EmptyLibrary } from "./empty-library";
import { MoveToFolderDialog } from "./move-to-folder-dialog";
import { RenameVideoDialog } from "./rename-video-dialog";
import { SortControl } from "./sort-control";
import { TagFilterRow } from "./tag-filter-row";
import { VideoCard } from "./video-card";
import { VideoRow } from "./video-row";
import { ViewModeToggle } from "./view-mode-toggle";

type LibraryViewProps = {
  initialVideos: VideoSummary[];
  initialViewMode: LibraryViewMode;
  initialFolders?: FolderSummary[];
  initialTags?: TagSummary[];
};

export function LibraryView({
  initialVideos,
  initialViewMode,
  initialFolders = [],
  initialTags = [],
}: LibraryViewProps) {
  const search = useSearchParams();
  const folderParam = search.get("folder");
  const [videos, setVideos] = useState(initialVideos);
  const [tags, setTags] = useState<TagSummary[]>(initialTags);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState(initialViewMode);
  const [sort, setSort] = useState<VideoSort>("recent");
  const [renameTarget, setRenameTarget] = useState<VideoSummary | null>(null);
  const [descriptionTarget, setDescriptionTarget] = useState<VideoSummary | null>(null);
  const [moveTarget, setMoveTarget] = useState<VideoSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoSummary | null>(null);
  const [tagsTarget, setTagsTarget] = useState<VideoSummary | null>(null);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const libraryMetrics = useLibraryMetrics();
  const [isUploadOpen, setIsUploadOpen] = useState(initialVideos.length === 0);

  useEffect(() => {
    if (initialTags.length > 0) return;
    let cancelled = false;
    listTags()
      .then((loaded) => {
        if (!cancelled) setTags(loaded);
      })
      .catch(() => {
        if (!cancelled) setTags([]);
      });
    return () => {
      cancelled = true;
    };
  }, [initialTags.length]);

  useEffect(() => {
    refresh(sort, selectedTagIds);
    // Folder changes come from the URL/sidebar. Sort and tag interactions call refresh directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderParam]);

  function refresh(nextSort: VideoSort, nextTagIds: string[]): void {
    const filters = {
      ...(folderParam !== null ? { folderId: folderParam } : {}),
      ...(nextTagIds.length > 0 ? { tagIds: nextTagIds } : {}),
    };
    startTransition(() => {
      void listVideos(nextSort, filters)
        .then(setVideos)
        .catch(() => setMessage("Library could not be refreshed."));
    });
  }

  function handleUploadDetailsToggle(event: SyntheticEvent<HTMLDetailsElement>): void {
    setIsUploadOpen(event.currentTarget.open);
  }

  function addUploaded(video: VideoSummary): void {
    setVideos((current) => [video, ...current]);
    setIsUploadOpen(false);
    libraryMetrics?.notifyVideoUploaded(video);
  }

  function changeViewMode(nextMode: LibraryViewMode): void {
    const previous = viewMode;
    setViewMode(nextMode);
    updateLibraryViewMode(nextMode).catch(() => {
      setViewMode(previous);
      setMessage("View preference could not be saved.");
    });
  }

  function changeSort(nextSort: VideoSort): void {
    setSort(nextSort);
    refresh(nextSort, selectedTagIds);
  }

  function toggleTag(tagId: string): void {
    const next = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter((id) => id !== tagId)
      : [...selectedTagIds, tagId];
    setSelectedTagIds(next);
    refresh(sort, next);
  }

  function clearTags(): void {
    setSelectedTagIds([]);
    refresh(sort, []);
  }

  function updateTitle(videoId: string, title: string): void {
    setVideos((current) => current.map((video) => (video.id === videoId ? { ...video, title } : video)));
  }

  function updateDescription(videoId: string, description: string): void {
    setVideos((current) => current.map((video) => (video.id === videoId ? { ...video, description } : video)));
  }

  function updateTags(videoId: string, nextTags: Array<{ id: string; name: string }>): void {
    setVideos((current) =>
      current.map((video) => (video.id === videoId ? { ...video, tags: nextTags } : video)),
    );
    void listTags().then(setTags).catch(() => undefined);
  }

  function removeVideo(videoId: string): void {
    const removed = videos.find((video) => video.id === videoId);
    setVideos((current) => current.filter((video) => video.id !== videoId));
    if (removed) libraryMetrics?.notifyVideoDeleted(removed.folderId);
  }

  function applyMove(videoId: string, folderId: string | null): void {
    const previous = videos.find((video) => video.id === videoId);
    setVideos((current) => {
      const filtersOut = matchesCurrentFolder(folderId, folderParam) ? null : videoId;
      return current
        .map((video) => (video.id === videoId ? { ...video, folderId } : video))
        .filter((video) => filtersOut === null || video.id !== filtersOut);
    });
    if (previous && previous.folderId !== folderId) {
      libraryMetrics?.notifyVideoMoved(videoId, previous.folderId, folderId);
    }
  }

  function retry(video: VideoSummary): void {
    retryVideo(video.id)
      .then((updated) => {
        setVideos((current) =>
          current.map((item) =>
            item.id === video.id ? { ...item, status: updated.status, failureReason: null } : item,
          ),
        );
      })
      .catch((caught) => setMessage(caught instanceof Error ? caught.message : "Retry failed."));
  }

  return (
    <section className="min-w-0">
      <div className="relative flex flex-wrap items-center gap-3 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-5 py-3 sm:px-6">
        <ViewModeToggle onChange={changeViewMode} value={viewMode} />
        <SortControl onChange={changeSort} value={sort} />
        <span className="font-mono text-[11px] uppercase text-[var(--vm-ink-faint)]">
          {isPending ? "Refreshing" : `Showing ${videos.length}`}
        </span>
        <a
          className="rounded-md border border-[var(--vm-line)] px-3 py-1 font-mono text-[11px] uppercase text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
          data-testid="manage-tags-link"
          href="/app/tags"
        >
          Manage tags
        </a>
        <details className="ml-auto" open={isUploadOpen} onToggle={handleUploadDetailsToggle}>
          <summary className="cursor-pointer rounded-md border border-[var(--vm-accent-strong)] bg-[var(--vm-accent)] px-4 py-2 text-sm font-semibold text-[var(--vm-accent-contrast)]">
            Upload
          </summary>
          <div className="absolute left-0 right-0 top-full z-10 border-b border-[var(--vm-line)] bg-[var(--vm-paper)] shadow-[var(--vm-shadow-md)]">
            <UploadPanel onUploaded={addUploaded} />
          </div>
        </details>
      </div>
      <TagFilterRow
        onClear={clearTags}
        onToggle={toggleTag}
        selectedTagIds={selectedTagIds}
        tags={tags}
      />
      {message ? <p className="border-b border-[var(--vm-line)] px-5 py-2 text-sm text-[var(--vm-error)] sm:px-6">{message}</p> : null}
      {videos.length === 0 && folderParam !== null ? (
        <EmptyFolder />
      ) : videos.length === 0 ? (
        <EmptyLibrary />
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              onDelete={setDeleteTarget}
              onDescribe={setDescriptionTarget}
              onEditTags={setTagsTarget}
              onMove={setMoveTarget}
              onRename={setRenameTarget}
              onRetry={retry}
              video={video}
            />
          ))}
        </div>
      ) : (
        <>
          <div className="hidden grid-cols-[92px_1fr_92px_104px_104px_120px_44px] gap-3 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--vm-ink-faint)] md:grid">
            <span>Thumb</span>
            <span>Title</span>
            <span>Duration</span>
            <span>Size</span>
            <span>Uploaded</span>
            <span>Status</span>
            <span />
          </div>
          {videos.map((video) => (
            <VideoRow
              key={video.id}
              onDelete={setDeleteTarget}
              onDescribe={setDescriptionTarget}
              onEditTags={setTagsTarget}
              onMove={setMoveTarget}
              onRename={setRenameTarget}
              onRetry={retry}
              video={video}
            />
          ))}
        </>
      )}
      {renameTarget ? (
        <RenameVideoDialog onClose={() => setRenameTarget(null)} onRenamed={updateTitle} video={renameTarget} />
      ) : null}
      {descriptionTarget ? (
        <EditDescriptionDialog
          onClose={() => setDescriptionTarget(null)}
          onUpdated={updateDescription}
          video={descriptionTarget}
        />
      ) : null}
      {moveTarget ? (
        <MoveToFolderDialog
          initialFolders={initialFolders}
          onAssigned={applyMove}
          onClose={() => setMoveTarget(null)}
          video={moveTarget}
        />
      ) : null}
      {deleteTarget ? (
        <DeleteVideoDialog
          onAlreadyDeleted={() => setMessage("This video has already been deleted")}
          onClose={() => setDeleteTarget(null)}
          onDeleted={removeVideo}
          video={deleteTarget}
        />
      ) : null}
      {tagsTarget ? (
        <EditTagsDialog
          onClose={() => setTagsTarget(null)}
          onSaved={updateTags}
          video={tagsTarget}
        />
      ) : null}
    </section>
  );
}

function matchesCurrentFolder(
  newFolderId: string | null,
  currentFolderParam: string | null,
): boolean {
  if (currentFolderParam === null) return true;
  if (currentFolderParam === UNFILED_FOLDER_PARAM) return newFolderId === null;
  return newFolderId === currentFolderParam;
}
