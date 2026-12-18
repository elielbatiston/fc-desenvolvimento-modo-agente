import { getBackendBaseUrl } from "@/lib/backend";

export type TagSummary = {
  id: string;
  name: string;
  usageCount: number;
};

export class TagApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function listTagsForCookie(cookie: string): Promise<TagSummary[]> {
  const response = await fetch(`${getBackendBaseUrl()}/api/tags`, {
    cache: "no-store",
    headers: { cookie },
  });
  if (!response.ok) return [];
  const body = (await response.json()) as unknown;
  return isTagListResponse(body) ? body.tags : [];
}

export async function listTags(): Promise<TagSummary[]> {
  const response = await fetch("/api/tags", { cache: "no-store" });
  const body = (await response.json()) as unknown;
  return response.ok && isTagListResponse(body) ? body.tags : [];
}

export async function createTag(name: string): Promise<TagSummary> {
  const response = await fetch("/api/tags", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isTagResponse(body)) {
    throw await tagApiError(body, response);
  }
  return body.tag;
}

export async function renameTag(tagId: string, name: string): Promise<{ id: string; name: string }> {
  const response = await fetch(`/api/tags/${tagId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isRenameResponse(body)) {
    throw await tagApiError(body, response);
  }
  return body.tag;
}

export async function deleteTag(tagId: string): Promise<void> {
  const response = await fetch(`/api/tags/${tagId}`, { method: "DELETE" });
  if (!response.ok) throw await tagApiError(await safeJson(response), response);
}

export type SetVideoTagsResponse = {
  tags: Array<{ id: string; name: string }>;
};

export async function setVideoTags(
  videoId: string,
  tagIds: string[],
  newTagNames: string[],
): Promise<SetVideoTagsResponse> {
  const response = await fetch(`/api/videos/${videoId}/tags`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tagIds, newTagNames }),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isSetVideoTagsResponse(body)) {
    throw await tagApiError(body, response);
  }
  return body;
}

export function isTagListResponse(value: unknown): value is { tags: TagSummary[] } {
  if (!value || typeof value !== "object") return false;
  const body = value as { tags?: unknown };
  return Array.isArray(body.tags) && body.tags.every(isTagSummary);
}

function isTagSummary(value: unknown): value is TagSummary {
  if (!value || typeof value !== "object") return false;
  const tag = value as Record<string, unknown>;
  return (
    typeof tag["id"] === "string" &&
    typeof tag["name"] === "string" &&
    typeof tag["usageCount"] === "number"
  );
}

function isTagResponse(value: unknown): value is { tag: TagSummary } {
  if (!value || typeof value !== "object") return false;
  const body = value as { tag?: unknown };
  return isTagSummary(body.tag);
}

function isRenameResponse(value: unknown): value is { tag: { id: string; name: string } } {
  if (!value || typeof value !== "object") return false;
  const body = value as { tag?: unknown };
  if (!body.tag || typeof body.tag !== "object") return false;
  const tag = body.tag as Record<string, unknown>;
  return typeof tag["id"] === "string" && typeof tag["name"] === "string";
}

function isSetVideoTagsResponse(value: unknown): value is SetVideoTagsResponse {
  if (!value || typeof value !== "object") return false;
  const body = value as { tags?: unknown };
  if (!Array.isArray(body.tags)) return false;
  return body.tags.every((tag) => {
    if (!tag || typeof tag !== "object") return false;
    const candidate = tag as Record<string, unknown>;
    return typeof candidate["id"] === "string" && typeof candidate["name"] === "string";
  });
}

async function tagApiError(body: unknown, response: Response): Promise<TagApiError> {
  const message = body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string"
    ? (body as { message: string }).message
    : `Tag request failed with status ${response.status}.`;
  const code = body && typeof body === "object" && typeof (body as { code?: unknown }).code === "string"
    ? (body as { code: string }).code
    : undefined;
  return new TagApiError(message, response.status, code);
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
