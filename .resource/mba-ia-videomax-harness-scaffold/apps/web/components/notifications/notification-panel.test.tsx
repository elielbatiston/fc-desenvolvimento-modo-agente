import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NotificationEntry } from "./notification-entry";
import { NotificationToggle } from "./notification-toggle";
import {
  ACTIVE_ITEM_STATUSES,
  isActiveItem,
  isTerminalItem,
  mergeFeed,
  type MergedNotificationItem,
} from "@/lib/notifications-feed";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("NotificationEntry", () => {
  it("renders_dismiss_button_only_on_terminal_entries", () => {
    const failedMarkup = renderToStaticMarkup(
      <NotificationEntry item={makeItem({ status: "failed", failureReason: "Reason" })} onDismiss={() => {}} />,
    );
    expect(failedMarkup).toContain("data-notif-dismiss");

    const validatingMarkup = renderToStaticMarkup(
      <NotificationEntry item={makeItem({ status: "validating" })} onDismiss={() => {}} />,
    );
    expect(validatingMarkup).not.toContain("data-notif-dismiss");
  });

  it("renders_failure_reason_on_failed_entries", () => {
    const markup = renderToStaticMarkup(
      <NotificationEntry
        item={makeItem({ status: "failed", failureReason: "Transcription service unavailable" })}
        onDismiss={() => {}}
      />,
    );
    expect(markup).toContain("Transcription service unavailable");
    expect(markup).toContain("data-notif-failure");
  });

  it("renders_progress_percent_on_uploading_entries", () => {
    const markup = renderToStaticMarkup(
      <NotificationEntry
        item={makeItem({ status: "uploading", progressPercent: 42 })}
        onDismiss={() => {}}
      />,
    );
    expect(markup).toContain("42%");
    expect(markup).toContain("data-notif-progress-bar");
  });

  it("renders_spinner_on_active_processing_entries", () => {
    const markup = renderToStaticMarkup(
      <NotificationEntry item={makeItem({ status: "transcribing" })} onDismiss={() => {}} />,
    );
    expect(markup).toContain("data-notif-spinner");
  });

  it("renders_thumbnail_image_when_state_ready", () => {
    const markup = renderToStaticMarkup(
      <NotificationEntry
        item={makeItem({
          status: "ready",
          thumbnailState: "ready",
          thumbnailUrl: "/media/thumbnails/v1.jpg",
          terminalAt: "2026-05-02T22:00:00.000Z",
        })}
        onDismiss={() => {}}
      />,
    );
    expect(markup).toContain('data-notif-thumb="ready"');
    expect(markup).toContain("/media/thumbnails/v1.jpg");
  });

  it("renders_placeholder_when_thumbnail_state_placeholder", () => {
    const markup = renderToStaticMarkup(
      <NotificationEntry item={makeItem({ status: "validating" })} onDismiss={() => {}} />,
    );
    expect(markup).toContain('data-notif-thumb="placeholder"');
  });
});

describe("NotificationToggle", () => {
  it("renders_with_data_attribute_for_contract_selectors", () => {
    const markup = renderToStaticMarkup(<NotificationToggle onClick={() => {}} />);
    expect(markup).toContain("data-notif-toggle");
    expect(markup).toContain("Open notifications");
  });
});

describe("merge-feed-summary", () => {
  it("computes_active_count_from_active_statuses_only", () => {
    const snapshot = mergeFeed({
      serverEntries: [
        {
          id: "v1",
          title: "v1",
          thumbnailUrl: null,
          thumbnailState: "placeholder",
          status: "validating",
          stage: "validate",
          progressPercent: 0,
          failureReason: null,
          terminalAt: null,
          uploadedAt: "2026-05-02T22:00:00.000Z",
        },
        {
          id: "v2",
          title: "v2",
          thumbnailUrl: null,
          thumbnailState: "placeholder",
          status: "ready",
          stage: null,
          progressPercent: 100,
          failureReason: null,
          terminalAt: "2026-05-02T21:30:00.000Z",
          uploadedAt: "2026-05-02T20:00:00.000Z",
        },
      ],
      uploadItems: [],
      uploadVideoIds: new Map(),
      dismissedIds: new Set(),
    });
    expect(snapshot.activeCount).toBe(1);
    expect(ACTIVE_ITEM_STATUSES).toContain("validating");
    expect(isActiveItem("uploading")).toBe(true);
    expect(isTerminalItem("ready")).toBe(true);
  });
});

function makeItem(overrides: Partial<MergedNotificationItem> & { status: MergedNotificationItem["status"] }): MergedNotificationItem {
  return {
    id: overrides.id ?? "v-1",
    videoId: overrides.videoId ?? overrides.id ?? "v-1",
    title: overrides.title ?? "Sample title",
    thumbnailUrl: overrides.thumbnailUrl ?? null,
    thumbnailState: overrides.thumbnailState ?? "placeholder",
    status: overrides.status,
    stage: overrides.stage ?? (overrides.status === "validating" ? "validate" : overrides.status === "transcribing" ? "transcribe" : overrides.status === "summarizing" ? "summarize" : null),
    progressPercent: overrides.progressPercent ?? 0,
    failureReason: overrides.failureReason ?? null,
    terminalAt: overrides.terminalAt ?? null,
    uploadedAt: overrides.uploadedAt ?? "2026-05-02T22:00:00.000Z",
    isInFlightUpload: overrides.isInFlightUpload ?? false,
  };
}
