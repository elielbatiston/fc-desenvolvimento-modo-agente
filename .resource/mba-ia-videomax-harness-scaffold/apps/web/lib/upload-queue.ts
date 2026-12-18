export const ACCEPTED_UPLOAD_EXTENSIONS = ["mp4", "mov", "mkv", "webm", "avi"] as const;
export const MAX_UPLOAD_BYTES = 2_147_483_648;

export type UploadStatus = "queued" | "uploading" | "complete" | "failed";

export type UploadFileLike = {
  name: string;
  size: number;
};

export type UploadQueueItem = {
  id: string;
  file: UploadFileLike;
  status: UploadStatus;
  loadedBytes: number;
  totalBytes: number;
  message: string | null;
};

export type UploadValidationResult =
  | { ok: true }
  | { ok: false; message: string };

export function validateUploadFile(file: UploadFileLike): UploadValidationResult {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ACCEPTED_UPLOAD_EXTENSIONS.includes(extension as (typeof ACCEPTED_UPLOAD_EXTENSIONS)[number])) {
    return { ok: false, message: "Only MP4, MOV, MKV, WEBM, and AVI files are supported" };
  }
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, message: "Files must be at most 2GB" };
  return { ok: true };
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_073_741_824) return `${trimNumber(bytes / 1_073_741_824)} GB`;
  if (bytes >= 1_048_576) return `${trimNumber(bytes / 1_048_576)} MB`;
  if (bytes >= 1024) return `${trimNumber(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function progressPercent(loadedBytes: number, totalBytes: number): number {
  if (totalBytes <= 0) return 0;
  return Math.min(100, Math.round((loadedBytes / totalBytes) * 100));
}

export function canStartUpload(activeUpload: boolean, items: UploadQueueItem[]): boolean {
  if (activeUpload) return false;
  return !items.some((item) => item.status === "uploading");
}

export class UploadQueueModel {
  private readonly queuedItems: UploadQueueItem[] = [];

  enqueue(files: UploadFileLike[]): { accepted: UploadQueueItem[]; rejected: string[] } {
    const accepted: UploadQueueItem[] = [];
    const rejected: string[] = [];
    for (const file of files) {
      const validation = validateUploadFile(file);
      if (!validation.ok) {
        rejected.push(validation.message);
        continue;
      }
      const item = createUploadItem(file);
      this.queuedItems.push(item);
      accepted.push(item);
    }
    return { accepted, rejected };
  }

  startNext(): UploadQueueItem | null {
    if (this.queuedItems.some((item) => item.status === "uploading")) return null;
    const item = this.queuedItems.find((queued) => queued.status === "queued");
    if (!item) return null;
    item.status = "uploading";
    return item;
  }

  updateProgress(id: string, loadedBytes: number): void {
    const item = this.find(id);
    if (!item) return;
    item.loadedBytes = Math.min(loadedBytes, item.totalBytes);
  }

  complete(id: string): void {
    const item = this.find(id);
    if (!item) return;
    item.status = "complete";
    item.loadedBytes = item.totalBytes;
  }

  fail(id: string, message = "Upload interrupted - retry"): void {
    const item = this.find(id);
    if (!item) return;
    item.status = "failed";
    item.message = message;
  }

  items(): UploadQueueItem[] {
    return this.queuedItems.map((item) => ({ ...item }));
  }

  private find(id: string): UploadQueueItem | undefined {
    return this.queuedItems.find((item) => item.id === id);
  }
}

export function createUploadItem(file: UploadFileLike): UploadQueueItem {
  return {
    id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    file,
    status: "queued",
    loadedBytes: 0,
    totalBytes: file.size,
    message: null,
  };
}

function trimNumber(value: number): string {
  return value.toFixed(value >= 10 ? 0 : 1).replace(/\.0$/, "");
}
