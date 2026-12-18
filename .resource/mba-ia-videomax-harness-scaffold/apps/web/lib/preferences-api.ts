import { getBackendBaseUrl } from "@/lib/backend";

export type LibraryViewMode = "grid" | "list";

export type Preferences = {
  libraryViewMode: LibraryViewMode;
};

export async function getPreferencesForCookie(cookie: string): Promise<Preferences> {
  const response = await fetch(`${getBackendBaseUrl()}/api/users/me/preferences`, {
    cache: "no-store",
    headers: { cookie },
  });
  if (!response.ok) return { libraryViewMode: "grid" };

  const body = (await response.json()) as unknown;
  return isPreferencesResponse(body) ? body.preferences : { libraryViewMode: "grid" };
}

export async function updateLibraryViewMode(libraryViewMode: LibraryViewMode): Promise<Preferences> {
  const response = await fetch("/api/users/me/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ libraryViewMode }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isPreferencesResponse(body)) {
    throw new Error("Unable to update library view mode.");
  }
  return body.preferences;
}

function isPreferencesResponse(value: unknown): value is { preferences: Preferences } {
  if (!value || typeof value !== "object") return false;
  const preferences = (value as { preferences?: unknown }).preferences;
  if (!preferences || typeof preferences !== "object") return false;
  const mode = (preferences as { libraryViewMode?: unknown }).libraryViewMode;
  return mode === "grid" || mode === "list";
}
