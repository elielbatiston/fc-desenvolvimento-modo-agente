// Session-scoped storage helpers for the notification panel. All keys are
// scoped per authenticated user id. Reads gracefully degrade to "absent" on
// the server (no `window`) and on browsers that have disabled `sessionStorage`.

const DISMISSED_KEY = (userId: string): string => `notif:dismissed:${userId}`;
const AUTO_EXPANDED_KEY = (userId: string): string => `notif:auto-expanded:${userId}`;
const FORCE_EMPTY_KEY = (userId: string): string => `notif:test-force-empty:${userId}`;

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function safeRead(key: string): string | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    /* ignore quota errors */
  }
}

export function readDismissedIds(userId: string): Set<string> {
  const raw = safeRead(DISMISSED_KEY(userId));
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return new Set(parsed.filter((id): id is string => typeof id === "string"));
    return new Set();
  } catch {
    return new Set();
  }
}

export function writeDismissedIds(userId: string, ids: Set<string>): void {
  safeWrite(DISMISSED_KEY(userId), JSON.stringify([...ids]));
}

export function addDismissedId(userId: string, id: string): Set<string> {
  const next = readDismissedIds(userId);
  next.add(id);
  writeDismissedIds(userId, next);
  return next;
}

export function readAutoExpanded(userId: string): boolean {
  return safeRead(AUTO_EXPANDED_KEY(userId)) === "1";
}

export function markAutoExpanded(userId: string): void {
  safeWrite(AUTO_EXPANDED_KEY(userId), "1");
}

export function readForceEmpty(userId: string): boolean {
  return safeRead(FORCE_EMPTY_KEY(userId)) === "1";
}

export const NOTIF_SESSION_KEYS = {
  dismissed: DISMISSED_KEY,
  autoExpanded: AUTO_EXPANDED_KEY,
  forceEmpty: FORCE_EMPTY_KEY,
};
