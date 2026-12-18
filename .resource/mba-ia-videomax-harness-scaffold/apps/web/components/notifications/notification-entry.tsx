"use client";

import { useRouter } from "next/navigation";
import type { MergedNotificationItem, NotificationItemStatus } from "@/lib/notifications-feed";
import { isActiveItem, isTerminalItem } from "@/lib/notifications-feed";
import { videoDetailHref } from "@/lib/routes";

type NotificationEntryProps = {
  item: MergedNotificationItem;
  onDismiss: (id: string) => void;
};

const STATUS_LABEL: Record<NotificationItemStatus, string> = {
  uploading: "uploading",
  validating: "validating",
  transcribing: "transcribing",
  summarizing: "summarizing",
  ready: "ready",
  failed: "failed",
};

export function NotificationEntry({ item, onDismiss }: NotificationEntryProps): React.JSX.Element {
  const router = useRouter();
  const showDismiss = isTerminalItem(item.status);
  const navigateTo = item.videoId ? videoDetailHref(item.videoId) : null;

  const handleClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    if ((event.target as HTMLElement).closest("[data-notif-dismiss]")) return;
    if (navigateTo) router.push(navigateTo);
  };

  const handleDismiss = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onDismiss(item.id);
  };

  return (
    <div
      data-testid="notification-entry"
      data-notif-entry
      data-notif-id={item.id}
      data-notif-status={item.status}
      data-notif-active={isActiveItem(item.status) ? "1" : "0"}
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && navigateTo) {
          event.preventDefault();
          router.push(navigateTo);
        }
      }}
      className="grid cursor-pointer grid-cols-[52px_1fr_auto] items-center gap-3 border-b border-[var(--vm-line)] px-3 py-2.5 last:border-b-0 hover:bg-[var(--vm-panel)]"
    >
      <div className="relative h-8 w-12 overflow-hidden rounded bg-[var(--vm-sunken)]">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt=""
            data-notif-thumb="ready"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            data-notif-thumb="placeholder"
            className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[var(--vm-ink-faint)]"
          >
            …
          </div>
        )}
        {item.status === "uploading" ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 font-mono text-[10px] text-white">
            <span data-notif-progress-percent>{item.progressPercent}%</span>
          </div>
        ) : null}
      </div>
      <div className="min-w-0">
        <div
          data-notif-title
          className="mb-1 truncate text-[12.5px] font-medium text-[var(--vm-ink)]"
          title={item.title}
        >
          {item.title}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[var(--vm-ink-muted)]">
          <span data-notif-status-label className="font-mono uppercase tracking-wide">
            {STATUS_LABEL[item.status]}
          </span>
          {isActiveItem(item.status) && item.status !== "uploading" ? (
            <span
              data-notif-spinner
              role="status"
              aria-label="Processing"
              className="inline-block h-3 w-3 animate-spin rounded-full border border-[var(--vm-line-strong)] border-t-[var(--vm-accent)]"
            />
          ) : null}
          {item.status === "uploading" ? (
            <div className="h-1 max-w-28 flex-1 overflow-hidden rounded-full bg-[var(--vm-sunken)]">
              <div
                data-notif-progress-bar
                className="h-full bg-[var(--vm-accent)]"
                style={{ width: `${item.progressPercent}%` }}
              />
            </div>
          ) : null}
          {item.status === "failed" && item.failureReason ? (
            <span data-notif-failure className="text-[10.5px] text-[var(--vm-error)]">
              {item.failureReason}
            </span>
          ) : null}
        </div>
      </div>
      {showDismiss ? (
        <button
          type="button"
          data-notif-dismiss
          aria-label="Dismiss notification"
          onClick={handleDismiss}
          className="rounded p-1 text-[var(--vm-ink-muted)] hover:bg-[var(--vm-sunken)] hover:text-[var(--vm-ink)]"
        >
          <span aria-hidden>×</span>
        </button>
      ) : (
        <span aria-hidden className="opacity-0">
          ×
        </span>
      )}
    </div>
  );
}
