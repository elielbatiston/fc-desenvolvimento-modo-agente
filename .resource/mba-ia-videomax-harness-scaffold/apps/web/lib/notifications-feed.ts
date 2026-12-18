import {
  ACTIVE_SERVER_STATUSES,
  TERMINAL_STATUSES,
  type NotificationFeedEntry,
  type NotificationServerStatus,
} from "@/lib/notifications-api";
import { progressPercent, type UploadQueueItem } from "@/lib/upload-queue";

export type NotificationItemStatus = NotificationServerStatus | "uploading";

export type MergedNotificationItem = {
  id: string;
  videoId: string | null;
  title: string;
  thumbnailUrl: string | null;
  thumbnailState: "ready" | "placeholder";
  status: NotificationItemStatus;
  stage: string | null;
  progressPercent: number;
  failureReason: string | null;
  terminalAt: string | null;
  uploadedAt: string;
  isInFlightUpload: boolean;
};

export const ACTIVE_ITEM_STATUSES: ReadonlyArray<NotificationItemStatus> = [
  "uploading",
  ...ACTIVE_SERVER_STATUSES,
];

export type FeedSnapshot = {
  items: MergedNotificationItem[];
  activeCount: number;
  isEmpty: boolean;
};

type Listener = (snapshot: FeedSnapshot) => void;

export type FeedSourceState = {
  serverEntries: NotificationFeedEntry[];
  uploadItems: UploadQueueItem[];
  uploadVideoIds: Map<string, string>;
  dismissedIds: Set<string>;
};

export class NotificationFeedModel {
  private state: FeedSourceState = {
    serverEntries: [],
    uploadItems: [],
    uploadVideoIds: new Map(),
    dismissedIds: new Set(),
  };
  private readonly listeners = new Set<Listener>();

  setServerEntries(entries: NotificationFeedEntry[]): void {
    this.state = { ...this.state, serverEntries: entries };
    this.emit();
  }

  setUploadItems(items: UploadQueueItem[]): void {
    this.state = { ...this.state, uploadItems: items };
    this.emit();
  }

  associateUploadWithVideo(uploadItemId: string, videoId: string): void {
    const next = new Map(this.state.uploadVideoIds);
    next.set(uploadItemId, videoId);
    this.state = { ...this.state, uploadVideoIds: next };
    this.emit();
  }

  setDismissedIds(ids: Set<string>): void {
    this.state = { ...this.state, dismissedIds: new Set(ids) };
    this.emit();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => this.listeners.delete(listener);
  }

  snapshot(): FeedSnapshot {
    return mergeFeed(this.state);
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) listener(snapshot);
  }
}

export function mergeFeed(state: FeedSourceState): FeedSnapshot {
  const items: MergedNotificationItem[] = [];
  const seenVideoIds = new Set<string>();

  for (const entry of state.serverEntries) {
    const isTerminal = isTerminalServer(entry.status);
    if (isTerminal && state.dismissedIds.has(entry.id)) continue;
    seenVideoIds.add(entry.id);
    items.push({
      id: entry.id,
      videoId: entry.id,
      title: entry.title,
      thumbnailUrl: entry.thumbnailUrl,
      thumbnailState: entry.thumbnailState,
      status: entry.status,
      stage: entry.stage,
      progressPercent: entry.progressPercent,
      failureReason: entry.failureReason,
      terminalAt: entry.terminalAt,
      uploadedAt: entry.uploadedAt,
      isInFlightUpload: false,
    });
  }

  const inFlightUploads = state.uploadItems.filter((item) => isUploadInFlight(item));
  for (const upload of inFlightUploads) {
    const associatedVideoId = state.uploadVideoIds.get(upload.id) ?? null;
    if (associatedVideoId && seenVideoIds.has(associatedVideoId)) continue;
    items.push({
      id: associatedVideoId ?? `upload:${upload.id}`,
      videoId: associatedVideoId,
      title: upload.file.name.replace(/\.[^.]+$/, ""),
      thumbnailUrl: null,
      thumbnailState: "placeholder",
      status: "uploading",
      stage: null,
      progressPercent: progressPercent(upload.loadedBytes, upload.totalBytes),
      failureReason: upload.message,
      terminalAt: null,
      uploadedAt: new Date().toISOString(),
      isInFlightUpload: true,
    });
  }

  items.sort(byRecency);
  const activeCount = items.filter((item) => isActiveItem(item.status)).length;
  return { items, activeCount, isEmpty: items.length === 0 };
}

function isUploadInFlight(item: UploadQueueItem): boolean {
  return item.status === "queued" || item.status === "uploading";
}

function isTerminalServer(status: NotificationServerStatus): boolean {
  return (TERMINAL_STATUSES as readonly NotificationServerStatus[]).includes(status);
}

export function isActiveItem(status: NotificationItemStatus): boolean {
  return (ACTIVE_ITEM_STATUSES as readonly NotificationItemStatus[]).includes(status);
}

export function isTerminalItem(status: NotificationItemStatus): boolean {
  return status === "ready" || status === "failed";
}

function byRecency(left: MergedNotificationItem, right: MergedNotificationItem): number {
  const leftActive = isActiveItem(left.status) ? 1 : 0;
  const rightActive = isActiveItem(right.status) ? 1 : 0;
  if (leftActive !== rightActive) return rightActive - leftActive;
  if (leftActive) return right.uploadedAt.localeCompare(left.uploadedAt);
  const leftKey = left.terminalAt ?? left.uploadedAt;
  const rightKey = right.terminalAt ?? right.uploadedAt;
  return rightKey.localeCompare(leftKey);
}
