export type NotificationFeedEntry = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  thumbnailState: "ready" | "placeholder";
  status: NotificationServerStatus;
  stage: string | null;
  progressPercent: number;
  failureReason: string | null;
  terminalAt: string | null;
  uploadedAt: string;
};

export type NotificationFeedResponse = {
  entries: NotificationFeedEntry[];
};

export type NotificationServerStatus =
  | "validating"
  | "transcribing"
  | "summarizing"
  | "ready"
  | "failed";

export const ACTIVE_SERVER_STATUSES: ReadonlyArray<NotificationServerStatus> = [
  "validating",
  "transcribing",
  "summarizing",
];

export const TERMINAL_STATUSES: ReadonlyArray<NotificationServerStatus> = ["ready", "failed"];

export async function fetchNotificationFeed(): Promise<NotificationFeedResponse> {
  if (typeof window === "undefined") return { entries: [] };
  try {
    const response = await fetch("/api/videos/notifications", { cache: "no-store" });
    if (!response.ok) return { entries: [] };
    const body = (await response.json()) as unknown;
    return isNotificationFeedResponse(body) ? body : { entries: [] };
  } catch {
    return { entries: [] };
  }
}

export function isNotificationFeedResponse(value: unknown): value is NotificationFeedResponse {
  if (!value || typeof value !== "object") return false;
  const body = value as { entries?: unknown };
  return Array.isArray(body.entries) && body.entries.every(isNotificationFeedEntry);
}

function isNotificationFeedEntry(value: unknown): value is NotificationFeedEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["id"] === "string" &&
    typeof v["title"] === "string" &&
    (typeof v["thumbnailUrl"] === "string" || v["thumbnailUrl"] === null) &&
    (v["thumbnailState"] === "ready" || v["thumbnailState"] === "placeholder") &&
    typeof v["status"] === "string" &&
    (typeof v["stage"] === "string" || v["stage"] === null) &&
    typeof v["progressPercent"] === "number" &&
    (typeof v["failureReason"] === "string" || v["failureReason"] === null) &&
    (typeof v["terminalAt"] === "string" || v["terminalAt"] === null) &&
    typeof v["uploadedAt"] === "string"
  );
}
