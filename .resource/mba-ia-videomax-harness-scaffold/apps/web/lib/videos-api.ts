import { getBackendBaseUrl } from "@/lib/backend";

export type VideoSummary = {
  id: string;
  title: string;
  description: string;
  originalFilename: string;
  fileSizeBytes: number;
  durationSeconds: number | null;
  containerFormat: string;
  status: string;
  failureReason: string | null;
  thumbnailUrl: string | null;
  thumbnailState: "ready" | "placeholder";
  uploadedAt: string;
  tags: Array<{ id: string; name: string }>;
  folderId: string | null;
};

export type VideoListFilters = {
  tagIds?: string[];
  folderId?: string;
};

export type VideoSort = "recent" | "oldest" | "title-asc";

export type VideoListResponse = {
  videos: VideoSummary[];
};

export type ProcessingStatus = {
  status: string;
  stage: string | null;
  attempt: number;
  nextAttemptAt: string | null;
  failureReason: string | null;
  detectedLanguage: string | null;
};

export type RetryResult = {
  status: string;
  stage: string | null;
  attempt: number;
  nextAttemptAt: string | null;
  failureReason: string | null;
};

export type VideoTranscriptionSegment = {
  index: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
};

export type VideoTranscription = {
  status: string;
  stage: string | null;
  detectedLanguage: string | null;
  segments: VideoTranscriptionSegment[];
};

export type VideoSummaryContent = {
  status: string;
  stage: string | null;
  overview: string | null;
  keyTopics: string[];
  failureReason: string | null;
};

export async function getVideoSummary(
  videoId: string,
  cookie?: string,
): Promise<VideoSummaryContent | null> {
  const init: RequestInit = { cache: "no-store" };
  if (cookie !== undefined) {
    init.headers = { cookie };
    const response = await fetch(
      `${getBackendBaseUrl()}/api/videos/${videoId}/summary`,
      init,
    );
    return readSummaryResponse(response);
  }
  const response = await fetch(`/api/videos/${videoId}/summary`, init);
  return readSummaryResponse(response);
}

async function readSummaryResponse(response: Response): Promise<VideoSummaryContent | null> {
  if (!response.ok) return null;
  const body = (await response.json()) as unknown;
  return isVideoSummaryContent(body) ? body : null;
}

export function isVideoSummaryContent(value: unknown): value is VideoSummaryContent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v["status"] !== "string") return false;
  if (typeof v["stage"] !== "string" && v["stage"] !== null) return false;
  if (typeof v["overview"] !== "string" && v["overview"] !== null) return false;
  if (!Array.isArray(v["keyTopics"])) return false;
  if (!v["keyTopics"].every((entry) => typeof entry === "string")) return false;
  if (typeof v["failureReason"] !== "string" && v["failureReason"] !== null) return false;
  return true;
}

export async function getVideoTranscription(
  videoId: string,
  cookie?: string,
): Promise<VideoTranscription | null> {
  const init: RequestInit = { cache: "no-store" };
  if (cookie !== undefined) {
    init.headers = { cookie };
    const response = await fetch(
      `${getBackendBaseUrl()}/api/videos/${videoId}/transcription`,
      init,
    );
    return readTranscriptionResponse(response);
  }
  const response = await fetch(`/api/videos/${videoId}/transcription`, init);
  return readTranscriptionResponse(response);
}

async function readTranscriptionResponse(response: Response): Promise<VideoTranscription | null> {
  if (!response.ok) return null;
  const body = (await response.json()) as unknown;
  return isVideoTranscription(body) ? body : null;
}

export function isVideoTranscription(value: unknown): value is VideoTranscription {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v["status"] !== "string") return false;
  if (typeof v["stage"] !== "string" && v["stage"] !== null) return false;
  if (typeof v["detectedLanguage"] !== "string" && v["detectedLanguage"] !== null) return false;
  if (!Array.isArray(v["segments"])) return false;
  return v["segments"].every(isVideoTranscriptionSegment);
}

function isVideoTranscriptionSegment(value: unknown): value is VideoTranscriptionSegment {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["index"] === "number" &&
    typeof v["startSeconds"] === "number" &&
    typeof v["endSeconds"] === "number" &&
    typeof v["text"] === "string"
  );
}

export async function listVideosForCookie(
  cookie: string,
  sort: VideoSort = "recent",
  filters: VideoListFilters = {},
): Promise<VideoSummary[]> {
  const url = new URL(`${getBackendBaseUrl()}/api/videos`);
  appendListParams(url, sort, filters);
  const response = await fetch(url, {
    cache: "no-store",
    headers: { cookie },
  });
  if (!response.ok) return [];

  const body = (await response.json()) as unknown;
  return isVideoListResponse(body) ? body.videos : [];
}

export async function getProcessingStatus(
  videoId: string,
  cookie: string,
): Promise<ProcessingStatus | null> {
  const response = await fetch(
    `${getBackendBaseUrl()}/api/videos/${videoId}/processing-status`,
    { cache: "no-store", headers: { cookie } },
  );
  if (!response.ok) return null;
  const body = (await response.json()) as unknown;
  return isProcessingStatus(body) ? body : null;
}

export async function listVideos(
  sort: VideoSort,
  filters: VideoListFilters = {},
): Promise<VideoSummary[]> {
  const url = new URL("/api/videos", window.location.origin);
  appendListParams(url, sort, filters);
  const response = await fetch(url, { cache: "no-store" });
  const body = (await response.json()) as unknown;
  return response.ok && isVideoListResponse(body) ? body.videos : [];
}

export async function renameVideo(videoId: string, title: string): Promise<VideoSummaryUpdate> {
  return patchVideo(videoId, { title });
}

export async function updateVideoDescription(videoId: string, description: string): Promise<VideoSummaryUpdate> {
  return patchVideo(videoId, { description });
}

export async function assignVideoToFolder(
  videoId: string,
  folderId: string | null,
): Promise<VideoSummaryUpdate> {
  return patchVideo(videoId, { folderId });
}

export async function deleteVideo(videoId: string): Promise<void> {
  const response = await fetch(`/api/videos/${videoId}`, { method: "DELETE" });
  if (!response.ok) throw new VideoApiError(await readErrorMessage(response), response.status);
}

export async function retryVideo(videoId: string): Promise<RetryResult> {
  const response = await fetch(`/api/videos/${videoId}/retry`, { method: "POST" });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isRetryResult(body)) {
    throw new VideoApiError(messageFromBody(body, response), response.status);
  }
  return body;
}

export function isVideoListResponse(value: unknown): value is VideoListResponse {
  if (!value || typeof value !== "object") return false;
  const body = value as { videos?: unknown };
  return Array.isArray(body.videos) && body.videos.every(isVideoSummary);
}

export function isUploadResponse(value: unknown): value is { video: VideoSummary } {
  if (!value || typeof value !== "object") return false;
  const body = value as { video?: unknown };
  return isVideoSummary(body.video);
}

export function isProcessingStatus(value: unknown): value is ProcessingStatus {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["status"] === "string" &&
    (typeof v["stage"] === "string" || v["stage"] === null) &&
    typeof v["attempt"] === "number" &&
    (typeof v["nextAttemptAt"] === "string" || v["nextAttemptAt"] === null) &&
    (typeof v["failureReason"] === "string" || v["failureReason"] === null) &&
    (typeof v["detectedLanguage"] === "string" || v["detectedLanguage"] === null)
  );
}

function appendListParams(url: URL, sort: VideoSort, filters: VideoListFilters): void {
  if (sort !== "recent") url.searchParams.set("sort", sort);
  if (filters.tagIds && filters.tagIds.length > 0) {
    url.searchParams.set("tags", filters.tagIds.join(","));
  }
  if (filters.folderId !== undefined) url.searchParams.set("folderId", filters.folderId);
}

function isVideoSummary(value: unknown): value is VideoSummary {
  if (!value || typeof value !== "object") return false;
  const video = value as Record<string, unknown>;
  return (
    typeof video["id"] === "string" &&
    typeof video["title"] === "string" &&
    typeof video["description"] === "string" &&
    typeof video["originalFilename"] === "string" &&
    typeof video["fileSizeBytes"] === "number" &&
    (typeof video["durationSeconds"] === "number" || video["durationSeconds"] === null) &&
    typeof video["containerFormat"] === "string" &&
    typeof video["status"] === "string" &&
    (typeof video["failureReason"] === "string" || video["failureReason"] === null) &&
    (typeof video["thumbnailUrl"] === "string" || video["thumbnailUrl"] === null) &&
    (video["thumbnailState"] === "ready" || video["thumbnailState"] === "placeholder") &&
    typeof video["uploadedAt"] === "string" &&
    isTagList(video["tags"]) &&
    (typeof video["folderId"] === "string" || video["folderId"] === null)
  );
}

function isTagList(value: unknown): value is Array<{ id: string; name: string }> {
  if (!Array.isArray(value)) return false;
  return value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    return typeof candidate["id"] === "string" && typeof candidate["name"] === "string";
  });
}

type VideoSummaryUpdate = {
  id: string;
  title: string;
  description: string;
  updatedAt: string;
  folderId?: string | null;
};

export class VideoApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function patchVideo(
  videoId: string,
  payload: { title?: string; description?: string; folderId?: string | null },
): Promise<VideoSummaryUpdate> {
  const response = await fetch(`/api/videos/${videoId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as unknown;
  if (!response.ok || !isVideoUpdateResponse(body)) {
    throw new VideoApiError(messageFromBody(body, response), response.status, codeFromBody(body));
  }
  return body.video;
}

function codeFromBody(body: unknown): string | undefined {
  if (body && typeof body === "object" && typeof (body as { code?: unknown }).code === "string") {
    return (body as { code: string }).code;
  }
  return undefined;
}

function isVideoUpdateResponse(value: unknown): value is { video: VideoSummaryUpdate } {
  if (!value || typeof value !== "object") return false;
  const video = (value as { video?: unknown }).video;
  if (!video || typeof video !== "object") return false;
  const candidate = video as Record<string, unknown>;
  return (
    typeof candidate["id"] === "string" &&
    typeof candidate["title"] === "string" &&
    typeof candidate["description"] === "string" &&
    typeof candidate["updatedAt"] === "string"
  );
}

function isRetryResult(value: unknown): value is RetryResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["status"] === "string" &&
    (typeof v["stage"] === "string" || v["stage"] === null) &&
    typeof v["attempt"] === "number" &&
    (typeof v["nextAttemptAt"] === "string" || v["nextAttemptAt"] === null) &&
    (typeof v["failureReason"] === "string" || v["failureReason"] === null)
  );
}

async function readErrorMessage(response: Response): Promise<string> {
  const body = await parseResponseJson(response);
  return messageFromBody(body, response);
}

async function parseResponseJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

function messageFromBody(body: unknown, response: Response): string {
  if (body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string") {
    return (body as { message: string }).message;
  }
  return `Video request failed with status ${response.status}.`;
}
