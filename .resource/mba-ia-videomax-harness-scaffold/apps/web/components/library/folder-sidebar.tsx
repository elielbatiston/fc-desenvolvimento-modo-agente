"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { sortFolders, UNFILED_FOLDER_PARAM, type FolderSummary } from "@/lib/folders-api";
import { FolderRow } from "./folder-row";
import { NewFolderInput } from "./new-folder-input";

type FolderSidebarProps = {
  folders: FolderSummary[];
  totalVideos: number;
  unfiledVideos: number;
  onFolderAdded: (folder: FolderSummary) => void;
  onFolderUpdated: (folder: FolderSummary) => void;
  onFolderRemoved: (folderId: string) => void;
};

export function FolderSidebar({
  folders,
  totalVideos,
  unfiledVideos,
  onFolderAdded,
  onFolderUpdated,
  onFolderRemoved,
}: FolderSidebarProps) {
  const router = useRouter();
  const search = useSearchParams();
  const sortedFolders = useMemo(() => sortFolders(folders), [folders]);
  const selected = search.get("folder") ?? "";

  function navigate(folderParam: string | null): void {
    const params = new URLSearchParams(search.toString());
    if (folderParam === null) params.delete("folder");
    else params.set("folder", folderParam);
    const query = params.toString();
    router.push(query.length > 0 ? `/app?${query}` : "/app");
  }

  function handleFolderRemoved(folderId: string): void {
    onFolderRemoved(folderId);
    if (selected === folderId) navigate(null);
  }

  return (
    <nav aria-label="Folders" className="grid gap-2 px-3 py-3 text-sm">
      <button
        aria-label="All videos"
        className={entryClass(selected === "")}
        onClick={() => navigate(null)}
        type="button"
      >
        All videos <span className="float-right font-mono text-xs">{totalVideos}</span>
      </button>
      <button
        aria-label="Unfiled"
        className={entryClass(selected === UNFILED_FOLDER_PARAM)}
        onClick={() => navigate(UNFILED_FOLDER_PARAM)}
        type="button"
      >
        Unfiled <span className="float-right font-mono text-xs">{unfiledVideos}</span>
      </button>
      <hr className="my-1 border-[var(--vm-line)]" />
      <ul className="grid gap-1">
        {sortedFolders.map((folder) => (
          <li key={folder.id}>
            <FolderRow
              folder={folder}
              isActive={selected === folder.id}
              onDeleted={handleFolderRemoved}
              onRenamed={onFolderUpdated}
              onSelected={() => navigate(folder.id)}
            />
          </li>
        ))}
      </ul>
      <NewFolderInput
        existingNames={sortedFolders.map((folder) => folder.name)}
        onCreated={onFolderAdded}
      />
    </nav>
  );
}

function entryClass(active: boolean): string {
  if (active) {
    return "rounded-md border-l-2 border-[var(--vm-accent)] bg-[var(--vm-accent-low)] px-3 py-2 text-left text-[var(--vm-accent-ink)]";
  }
  return "rounded-md px-3 py-2 text-left text-[var(--vm-ink-muted)] hover:bg-[var(--vm-accent-low)] hover:text-[var(--vm-accent-ink)]";
}
