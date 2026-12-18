"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  NotificationFeedModel,
  type FeedSnapshot,
  type MergedNotificationItem,
} from "@/lib/notifications-feed";
import { NotificationsPoller } from "@/lib/notifications-poller";
import {
  addDismissedId,
  markAutoExpanded,
  readAutoExpanded,
  readDismissedIds,
} from "@/lib/notifications-session";
import { NotificationEntry } from "./notification-entry";
import { NotificationToggle } from "./notification-toggle";

type NotificationPanelProps = {
  userId: string;
};

export function NotificationPanel({ userId }: NotificationPanelProps): React.JSX.Element | null {
  const model = useMemo(() => new NotificationFeedModel(), []);
  const pollerRef = useRef<NotificationsPoller | null>(null);
  const [snapshot, setSnapshot] = useState<FeedSnapshot>(() => model.snapshot());
  // forceOpenWhenEmpty is set when the user clicks the bell toggle while empty;
  // it expands an empty-state panel and is reset back to false when the user
  // collapses the empty panel (which will re-show the toggle next render).
  const [forceOpenWhenEmpty, setForceOpenWhenEmpty] = useState<boolean>(false);
  const autoExpandedThisSession = useRef<boolean>(false);
  const previousActiveCount = useRef<number>(0);

  useEffect(() => {
    model.setDismissedIds(readDismissedIds(userId));
    autoExpandedThisSession.current = readAutoExpanded(userId);
  }, [model, userId]);

  useEffect(() => {
    return model.subscribe((next) => {
      setSnapshot(next);
      if (
        !autoExpandedThisSession.current &&
        previousActiveCount.current === 0 &&
        next.items.some((item) => item.status === "uploading" || item.status === "validating")
      ) {
        autoExpandedThisSession.current = true;
        markAutoExpanded(userId);
      }
      previousActiveCount.current = next.activeCount;
    });
  }, [model, userId]);

  useEffect(() => {
    const poller = new NotificationsPoller(model, userId);
    pollerRef.current = poller;
    poller.start();
    return () => {
      poller.stop();
      pollerRef.current = null;
    };
  }, [model, userId]);

  const handleDismiss = (id: string): void => {
    const next = addDismissedId(userId, id);
    model.setDismissedIds(next);
  };

  const handleToggleClick = (): void => setForceOpenWhenEmpty(true);
  const handleCollapseClick = (): void => setForceOpenWhenEmpty(false);

  if (snapshot.isEmpty && !forceOpenWhenEmpty) {
    return <NotificationToggle onClick={handleToggleClick} />;
  }

  return (
    <div
      data-testid="notification-panel"
      data-notif-panel
      data-notif-empty={snapshot.isEmpty ? "1" : "0"}
      className="fixed bottom-4 right-4 z-40 flex w-[340px] flex-col overflow-hidden rounded-lg border border-[var(--vm-line)] bg-[var(--vm-surface)] text-[var(--vm-ink)] shadow-[var(--vm-shadow-lg)]"
      style={{ maxHeight: "70vh" }}
    >
      <PanelHeaderBar snapshot={snapshot} onCollapseClick={handleCollapseClick} />
      <div className="flex-1 overflow-y-auto">
        {snapshot.items.length === 0 ? (
          <div className="px-4 py-6 text-center text-[12px] text-[var(--vm-ink-muted)]">
            No active or recent activity.
          </div>
        ) : (
          snapshot.items.map((item) => (
            <NotificationEntry key={uniqueKey(item)} item={item} onDismiss={handleDismiss} />
          ))
        )}
      </div>
    </div>
  );
}

type PanelHeaderBarProps = {
  snapshot: FeedSnapshot;
  onCollapseClick: () => void;
};

function PanelHeaderBar({ snapshot, onCollapseClick }: PanelHeaderBarProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-2 border-b border-[var(--vm-line)] bg-[var(--vm-panel)] px-4 py-2.5">
      <span className="inline-flex text-[var(--vm-accent)]" aria-hidden>
        <svg
          viewBox="0 0 24 24"
          width={16}
          height={16}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9Z" />
          <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
        </svg>
      </span>
      <span data-notif-header-title className="text-[13px] font-semibold tracking-tight">
        Processing
      </span>
      <span
        data-notif-active-count
        className="rounded border border-[var(--vm-accent-strong)] bg-[var(--vm-accent-low)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--vm-accent-ink)]"
      >
        {snapshot.activeCount}
      </span>
      <span className="flex-1" />
      <button
        type="button"
        data-notif-collapse
        aria-label="Collapse notifications"
        onClick={onCollapseClick}
        className="rounded p-1 text-[var(--vm-ink-muted)] hover:bg-[var(--vm-sunken)] hover:text-[var(--vm-ink)]"
      >
        <span aria-hidden>▾</span>
      </button>
    </div>
  );
}

function uniqueKey(item: MergedNotificationItem): string {
  return item.videoId ?? item.id;
}
