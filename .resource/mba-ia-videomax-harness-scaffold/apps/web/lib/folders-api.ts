import { getBackendBaseUrl } from "@/lib/backend";

export const UNFILED_FOLDER_PARAM = "unfiled";

export type FolderSummary = {
  id: string;
  name: string;
  videoCount: number;
};

export function sortFolders(input: FolderSummary[]): FolderSummary[] {
  return input
    .slice()
    .sort((left, right) => left.name.toLowerCase().localeCompare(right.name.toLowerCase()));
}

export type FolderListResponse = {
  folders: FolderSummary[];
};

export class FolderApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function listFoldersForCookie(cookie: string): Promise<FolderSummary[]> {
  const response = await fetch(`${getBackendBaseUrl()}/api/folders`, {
    cache: "no-store",
    headers: { cookie },
  });
  if (!response.ok) return [];
  const body = (await response.json()) as unknown;
  return isFolderListResponse(body) ? body.folders : [];
}

export async function listFolders(): Promise<FolderSummary[]> {
  const response = await fetch("/api/folders", { cache: "no-store" });
  const body = (await response.json()) as unknown;
  return response.ok && isFolderListResponse(body) ? body.folders : [];
}

export async function createFolder(name: string): Promise<FolderSummary> {
  const response = await fetch("/api/folders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isFolderEnvelope(body)) {
    throw await toFolderApiError(body, response);
  }
  return body.folder;
}

export async function renameFolder(folderId: string, name: string): Promise<FolderSummary> {
  const response = await fetch(`/api/folders/${folderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isFolderEnvelope(body)) {
    throw await toFolderApiError(body, response);
  }
  return body.folder;
}

export async function deleteFolder(folderId: string): Promise<void> {
  const response = await fetch(`/api/folders/${folderId}`, { method: "DELETE" });
  if (!response.ok && response.status !== 204) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw await toFolderApiError(body, response);
  }
}

function isFolderListResponse(value: unknown): value is FolderListResponse {
  if (!value || typeof value !== "object") return false;
  const folders = (value as { folders?: unknown }).folders;
  return Array.isArray(folders) && folders.every(isFolderSummary);
}

function isFolderEnvelope(value: unknown): value is { folder: FolderSummary } {
  if (!value || typeof value !== "object") return false;
  return isFolderSummary((value as { folder?: unknown }).folder);
}

function isFolderSummary(value: unknown): value is FolderSummary {
  if (!value || typeof value !== "object") return false;
  const folder = value as Record<string, unknown>;
  return (
    typeof folder["id"] === "string" &&
    typeof folder["name"] === "string" &&
    typeof folder["videoCount"] === "number"
  );
}

async function toFolderApiError(body: unknown, response: Response): Promise<FolderApiError> {
  if (body && typeof body === "object") {
    const message = typeof (body as { message?: unknown }).message === "string"
      ? (body as { message: string }).message
      : `Folder request failed with status ${response.status}.`;
    const code = typeof (body as { code?: unknown }).code === "string"
      ? (body as { code: string }).code
      : undefined;
    return new FolderApiError(message, response.status, code);
  }
  return new FolderApiError(`Folder request failed with status ${response.status}.`, response.status);
}
