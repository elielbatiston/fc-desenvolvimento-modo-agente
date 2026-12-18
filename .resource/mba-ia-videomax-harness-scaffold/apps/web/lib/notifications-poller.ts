import { fetchNotificationFeed, type NotificationFeedEntry } from "@/lib/notifications-api";
import type { NotificationFeedModel } from "@/lib/notifications-feed";
import { readForceEmpty } from "@/lib/notifications-session";

const DEFAULT_INTERVAL_MS = 3000;

export const NOTIF_POLL_INTERVAL_MS = readPollIntervalMs();

function readPollIntervalMs(): number {
  // NEXT_PUBLIC_NOTIF_POLL_INTERVAL_MS lets test runs override the default
  // (3s) to keep timing assertions tight.
  const raw = process.env["NEXT_PUBLIC_NOTIF_POLL_INTERVAL_MS"];
  if (!raw) return DEFAULT_INTERVAL_MS;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_INTERVAL_MS;
  return value;
}

type Fetcher = () => Promise<{ entries: NotificationFeedEntry[] }>;

export type PollerOptions = {
  intervalMs?: number;
  fetcher?: Fetcher;
  fireFirstSync?: boolean;
};

export class NotificationsPoller {
  private timerId: ReturnType<typeof setInterval> | null = null;
  private readonly intervalMs: number;
  private readonly fetcher: Fetcher;
  private readonly fireFirstSync: boolean;
  private isHidden = false;
  private isRunning = false;
  private visibilityListener: (() => void) | null = null;

  constructor(
    private readonly feed: NotificationFeedModel,
    private readonly userId: string,
    options: PollerOptions = {},
  ) {
    this.intervalMs = options.intervalMs ?? NOTIF_POLL_INTERVAL_MS;
    this.fetcher = options.fetcher ?? fetchNotificationFeed;
    this.fireFirstSync = options.fireFirstSync ?? this.intervalMs < DEFAULT_INTERVAL_MS;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.attachVisibility();
    if (this.fireFirstSync) {
      void this.tick();
    }
    this.startTimer();
  }

  stop(): void {
    this.isRunning = false;
    this.clearTimer();
    this.detachVisibility();
  }

  async tick(): Promise<void> {
    if (this.isHidden) return;
    const response = await this.fetcher();
    const forceEmpty = readForceEmpty(this.userId);
    const entries = forceEmpty ? [] : response.entries;
    this.feed.setServerEntries(entries);
  }

  private startTimer(): void {
    if (typeof window === "undefined") return;
    this.clearTimer();
    this.timerId = setInterval(() => {
      void this.tick();
    }, this.intervalMs);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private attachVisibility(): void {
    if (typeof document === "undefined") return;
    this.isHidden = document.visibilityState === "hidden";
    this.visibilityListener = () => {
      const wasHidden = this.isHidden;
      this.isHidden = document.visibilityState === "hidden";
      if (wasHidden && !this.isHidden) void this.tick();
    };
    document.addEventListener("visibilitychange", this.visibilityListener);
  }

  private detachVisibility(): void {
    if (typeof document === "undefined") return;
    if (this.visibilityListener) {
      document.removeEventListener("visibilitychange", this.visibilityListener);
      this.visibilityListener = null;
    }
  }
}
