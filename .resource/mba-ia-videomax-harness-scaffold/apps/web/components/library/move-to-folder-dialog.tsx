"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import {
  createFolder,
  FolderApiError,
  listFolders,
  sortFolders,
  type FolderSummary,
} from "@/lib/folders-api";
import { assignVideoToFolder, type VideoSummary } from "@/lib/videos-api";

type MoveToFolderDialogProps = {
  video: VideoSummary;
  initialFolders?: FolderSummary[];
  onClose: () => void;
  onAssigned: (videoId: string, folderId: string | null) => void;
};

export function MoveToFolderDialog({
  video,
  initialFolders,
  onClose,
  onAssigned,
}: MoveToFolderDialogProps) {
  const [folders, setFolders] = useState<FolderSummary[]>(
    initialFolders ? sortFolders(initialFolders) : [],
  );
  const [loading, setLoading] = useState(initialFolders === undefined);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Always re-fetch the folder list when the dialog mounts. The parent's
  // `initialFolders` is an SSR snapshot and may not include folders the user
  // created or renamed in the same client session via the sidebar.
  useEffect(() => {
    listFolders()
      .then((data) => setFolders(sortFolders(data)))
      .catch(() => {
        if (initialFolders === undefined) setError("Unable to load folders.");
      })
      .finally(() => setLoading(false));
    // Run exactly once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function assignExisting(folderId: string): Promise<void> {
    setSubmitting(true);
    try {
      await assignVideoToFolder(video.id, folderId);
      onAssigned(video.id, folderId);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to move video.");
    } finally {
      setSubmitting(false);
    }
  }

  async function createAndAssign(): Promise<void> {
    const trimmed = newName.trim();
    if (trimmed.length === 0 || trimmed.length > 80) {
      setError("Folder name must be 1 to 80 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const folder = await createFolder(trimmed);
      await assignVideoToFolder(video.id, folder.id);
      onAssigned(video.id, folder.id);
      onClose();
    } catch (caught) {
      if (caught instanceof FolderApiError && caught.code === "duplicate_folder_name") {
        setError(`A folder named "${trimmed}" already exists.`);
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to create folder.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog onClose={onClose} title={`Move "${video.title}" to folder`}>
      <div className="grid gap-4">
        {loading ? <p className="text-sm text-[var(--vm-ink-muted)]">Loading folders…</p> : null}
        {!loading && folders.length === 0 && !creating ? (
          <p className="text-sm text-[var(--vm-ink-muted)]">No folders yet — create the first one.</p>
        ) : null}
        {!creating ? (
          <ul className="grid max-h-64 gap-1 overflow-auto">
            {folders.map((folder) => (
              <li key={folder.id}>
                <button
                  aria-label={`Move to ${folder.name}`}
                  className="flex w-full items-center justify-between rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 py-2 text-left text-sm text-[var(--vm-ink)] hover:border-[var(--vm-accent)]"
                  disabled={submitting}
                  onClick={() => void assignExisting(folder.id)}
                  type="button"
                >
                  <span className="truncate">{folder.name}</span>
                  <span className="ml-2 font-mono text-xs text-[var(--vm-ink-muted)]">
                    {folder.videoCount}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {creating ? (
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void createAndAssign();
            }}
          >
            <label className="grid gap-1 text-sm text-[var(--vm-ink-muted)]">
              Folder name
              <input
                aria-label="New folder name"
                autoFocus
                className="h-10 rounded-md border border-[var(--vm-line)] bg-[var(--vm-surface)] px-3 text-[var(--vm-ink)] outline-none focus:border-[var(--vm-accent)]"
                maxLength={80}
                onChange={(event) => {
                  setNewName(event.currentTarget.value);
                  setError("");
                }}
                value={newName}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                className="h-9 rounded-md border border-[var(--vm-line)] px-3 text-sm"
                onClick={() => {
                  setCreating(false);
                  setError("");
                  setNewName("");
                }}
                type="button"
              >
                Back
              </button>
              <button
                className="h-9 rounded-md bg-[var(--vm-accent)] px-3 text-sm font-semibold text-[var(--vm-accent-contrast)] disabled:opacity-50"
                disabled={submitting}
                type="submit"
              >
                Create &amp; move
              </button>
            </div>
          </form>
        ) : (
          <button
            className="rounded-md border border-dashed border-[var(--vm-line)] px-3 py-2 text-left text-sm text-[var(--vm-ink-muted)] hover:border-[var(--vm-accent)] hover:text-[var(--vm-accent)]"
            onClick={() => {
              setCreating(true);
              setError("");
            }}
            type="button"
          >
            + Create new folder
          </button>
        )}
        {error ? <p className="text-sm text-[var(--vm-error)]">{error}</p> : null}
        <div className="flex justify-end">
          <button
            className="h-9 rounded-md border border-[var(--vm-line)] px-3 text-sm"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}

