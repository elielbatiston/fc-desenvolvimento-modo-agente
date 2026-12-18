"use client";

import { useState } from "react";
import type { FolderSummary } from "@/lib/folders-api";
import { DeleteFolderDialog } from "./delete-folder-dialog";
import { RenameFolderInput } from "./rename-folder-input";

type FolderRowProps = {
  folder: FolderSummary;
  isActive: boolean;
  onSelected: () => void;
  onRenamed: (folder: FolderSummary) => void;
  onDeleted: (folderId: string) => void;
};

export function FolderRow({ folder, isActive, onSelected, onRenamed, onDeleted }: FolderRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (renaming) {
    return (
      <RenameFolderInput
        folder={folder}
        onCancel={() => setRenaming(false)}
        onRenamed={(updated) => {
          setRenaming(false);
          onRenamed(updated);
        }}
      />
    );
  }

  return (
    <div className="relative flex items-center gap-1">
      <button
        aria-label={`Folder ${folder.name}`}
        className={baseClass(isActive)}
        onClick={onSelected}
        type="button"
      >
        <span className="truncate">{folder.name}</span>
        <span className="ml-2 font-mono text-xs">{folder.videoCount}</span>
      </button>
      <details
        className="relative"
        onClick={(event) => event.stopPropagation()}
        open={menuOpen}
      >
        <summary
          aria-label={`Actions for folder ${folder.name}`}
          className="inline-flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-md text-xs text-[var(--vm-ink-muted)] hover:text-[var(--vm-ink)]"
          onClick={(event) => {
            event.preventDefault();
            setMenuOpen((current) => !current);
          }}
        >
          •••
        </summary>
        <div className="absolute right-0 z-30 mt-1 w-36 overflow-hidden rounded-md border border-[var(--vm-line)] bg-[var(--vm-panel)] py-1 shadow-[var(--vm-shadow-md)]">
          <button
            className="block w-full px-3 py-2 text-left text-sm text-[var(--vm-ink-muted)] hover:bg-[var(--vm-accent-low)] hover:text-[var(--vm-accent-ink)]"
            onClick={() => {
              setMenuOpen(false);
              setRenaming(true);
            }}
            type="button"
          >
            Rename
          </button>
          <button
            className="block w-full px-3 py-2 text-left text-sm text-[var(--vm-ink-muted)] hover:bg-[var(--vm-accent-low)] hover:text-[var(--vm-accent-ink)]"
            onClick={() => {
              setMenuOpen(false);
              setConfirmingDelete(true);
            }}
            type="button"
          >
            Delete
          </button>
        </div>
      </details>
      {confirmingDelete ? (
        <DeleteFolderDialog
          folder={folder}
          onClose={() => setConfirmingDelete(false)}
          onDeleted={() => {
            setConfirmingDelete(false);
            onDeleted(folder.id);
          }}
        />
      ) : null}
    </div>
  );
}

function baseClass(active: boolean): string {
  if (active) {
    return "flex flex-1 items-center justify-between rounded-md border-l-2 border-[var(--vm-accent)] bg-[var(--vm-accent-low)] px-3 py-2 text-left text-[var(--vm-accent-ink)]";
  }
  return "flex flex-1 items-center justify-between rounded-md px-3 py-2 text-left text-[var(--vm-ink-muted)] hover:bg-[var(--vm-accent-low)] hover:text-[var(--vm-accent-ink)]";
}
