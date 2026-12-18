"use client";

import { useRef, useState } from "react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ToastRegion } from "@/components/ui/toast-region";
import type { VideoSummary } from "@/lib/videos-api";
import { isUploadResponse } from "@/lib/videos-api";
import {
  createUploadItem,
  canStartUpload,
  formatBytes,
  progressPercent,
  validateUploadFile,
  type UploadQueueItem,
} from "@/lib/upload-queue";

type UploadPanelProps = {
  onUploaded: (video: VideoSummary) => void;
};

export function UploadPanel({ onUploaded }: UploadPanelProps) {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [toasts, setToasts] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<UploadQueueItem[]>([]);
  const activeUploadRef = useRef(false);

  function pushToasts(messages: string[]): void {
    setToasts(messages);
    window.setTimeout(() => setToasts([]), 3500);
  }

  function updateItems(transform: (current: UploadQueueItem[]) => UploadQueueItem[]): UploadQueueItem[] {
    const next = transform(itemsRef.current);
    itemsRef.current = next;
    setItems(next);
    return next;
  }

  function startNextUpload(): void {
    if (activeUploadRef.current) return;
    const item = itemsRef.current.find((queued) => queued.status === "queued");
    if (!item) return;

    activeUploadRef.current = true;
    updateItems((current) => markUploading(current, item.id));
    uploadFile(item.file as File, (loaded) => {
      updateItems((current) => updateProgress(current, item.id, loaded));
    })
      .then((video) => {
        updateItems((current) => markComplete(current, item.id));
        onUploaded(video);
      })
      .catch(() => {
        updateItems((current) => markFailed(current, item.id));
        pushToasts(["Upload interrupted - retry"]);
      })
      .finally(() => {
        activeUploadRef.current = false;
        window.setTimeout(startNextUpload, 0);
      });
  }

  function handleFiles(fileList: FileList | null): void {
    const files = Array.from(fileList ?? []);
    const accepted: UploadQueueItem[] = [];
    const rejected: string[] = [];
    for (const file of files) {
      const validation = validateUploadFile(file);
      if (validation.ok) accepted.push(createUploadItem(file));
      else rejected.push(validation.message);
    }
    if (accepted.length > 0) {
      const shouldStart = canStartUpload(activeUploadRef.current, itemsRef.current);
      updateItems((current) => [...current, ...accepted]);
      if (shouldStart) window.setTimeout(startNextUpload, 0);
    }
    if (rejected.length > 0) pushToasts([...new Set(rejected)]);
  }

  return (
    <section className="grid gap-4 p-5 sm:p-6 xl:grid-cols-[1.5fr_1fr]">
      <div className="grid gap-4">
        <div
          className="relative rounded-lg border border-dashed border-[var(--vm-accent)] bg-[var(--vm-surface)] px-5 py-9 text-center shadow-[var(--vm-shadow-sm)]"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            handleFiles(event.dataTransfer.files);
          }}
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-[var(--vm-accent-low)] text-2xl text-[var(--vm-accent)]">
            ↑
          </div>
          <p className="text-xl font-semibold">Drop your video here</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--vm-ink-muted)]">
            Or pick a file from your computer. One file at a time; the rest wait in this session.
          </p>
          <button
            className="mt-5 h-10 rounded-md border border-[var(--vm-accent-strong)] bg-[var(--vm-accent)] px-4 text-sm font-semibold text-[var(--vm-accent-contrast)]"
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            Upload video
          </button>
          <input
            accept=".mp4,.mov,.mkv,.webm,.avi"
            className="sr-only"
            multiple
            onChange={(event) => handleFiles(event.currentTarget.files)}
            ref={inputRef}
            type="file"
          />
          <p className="mt-5 font-mono text-[11px] uppercase text-[var(--vm-ink-faint)]">
            MP4 · MOV · MKV · WEBM · AVI · max 2GB
          </p>
        </div>
        <div className="overflow-hidden rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)]">
          <div className="flex items-center border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-4 py-3">
            <p className="text-sm font-semibold">In this session</p>
            <span className="ml-2 rounded border border-[var(--vm-line)] px-2 py-0.5 font-mono text-[11px] text-[var(--vm-ink-muted)]">
              {items.length}
            </span>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-5 text-sm text-[var(--vm-ink-muted)]">Upload progress appears here</p>
          ) : (
            items.map((item) => <QueueRow item={item} key={item.id} />)
          )}
        </div>
      </div>
      <aside className="rounded-lg border border-[var(--vm-line)] bg-[var(--vm-panel)] p-4">
        <p className="text-sm font-semibold">You can keep browsing</p>
        <p className="mt-2 text-sm leading-6 text-[var(--vm-ink-muted)]">
          Existing library content remains available while uploads run. New uploads appear below as soon as the backend accepts them.
        </p>
      </aside>
      <ToastRegion messages={toasts} />
    </section>
  );
}

function QueueRow({ item }: { item: UploadQueueItem }) {
  const percent = progressPercent(item.loadedBytes, item.totalBytes);
  return (
    <div className="grid gap-3 border-b border-[var(--vm-line)] px-4 py-3 last:border-b-0 sm:grid-cols-[1fr_140px]">
      <div className="min-w-0">
        <p className="truncate font-mono text-xs text-[var(--vm-ink)]">{item.file.name}</p>
        <div className="mt-2">
          <ProgressBar label={`Upload progress for ${item.file.name}`} value={percent} />
        </div>
        {item.message ? <p className="mt-2 text-xs text-[var(--vm-error)]">{item.message}</p> : null}
      </div>
      <p className="font-mono text-[11px] uppercase text-[var(--vm-ink-muted)] sm:text-right">
        {percent}% · {formatBytes(item.loadedBytes)} / {formatBytes(item.totalBytes)}
      </p>
    </div>
  );
}

function uploadFile(file: File, onProgress: (loaded: number) => void): Promise<VideoSummary> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const body = new FormData();
    body.append("file", file);
    request.open("POST", "/api/videos/upload");
    request.upload.onprogress = (event) => onProgress(event.loaded);
    request.onerror = () => reject(new Error("upload interrupted"));
    request.onload = () => {
      const parsed = parseJson(request.responseText);
      if (request.status >= 200 && request.status < 300 && isUploadResponse(parsed)) {
        resolve(parsed.video);
        return;
      }
      reject(new Error("upload failed"));
    };
    request.send(body);
  });
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function markUploading(items: UploadQueueItem[], id: string): UploadQueueItem[] {
  return items.map((item) => (item.id === id ? { ...item, status: "uploading" } : item));
}

function updateProgress(items: UploadQueueItem[], id: string, loadedBytes: number): UploadQueueItem[] {
  return items.map((item) =>
    item.id === id ? { ...item, loadedBytes: Math.min(loadedBytes, item.totalBytes) } : item,
  );
}

function markComplete(items: UploadQueueItem[], id: string): UploadQueueItem[] {
  return items.map((item) =>
    item.id === id ? { ...item, status: "complete", loadedBytes: item.totalBytes, message: null } : item,
  );
}

function markFailed(items: UploadQueueItem[], id: string): UploadQueueItem[] {
  return items.map((item) =>
    item.id === id ? { ...item, status: "failed", message: "Upload interrupted - retry" } : item,
  );
}
