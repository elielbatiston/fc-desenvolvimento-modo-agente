import type { Video } from "@/domain/video/video.entity";
import type {
  NotificationFeedEntry,
  NotificationFeedQueries,
} from "@/domain/video/notification-feed.queries";
import type {
  VideoFolderFilter,
  VideoListFilters,
  VideoListReadModel,
  VideoListSort,
  VideoQueries,
} from "@/domain/video/video.queries";
import type { InMemoryVideoTagRepository } from "@/infra/repository/tag/video-tag.in-memory-repository";
import type { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";

const ACTIVE_STATUSES = ["validating", "transcribing", "summarizing"] as const;
const TERMINAL_STATUSES = ["ready", "failed"] as const;
const TERMINAL_WINDOW_MS = 60 * 60 * 1000;

export type FolderFilterResolver = (videoId: string) => string | null;

export class InMemoryVideoQueries implements VideoQueries, NotificationFeedQueries {
  constructor(
    private readonly videos: InMemoryVideoRepository,
    private readonly publicMediaPath = "/media",
    private readonly videoTags?: InMemoryVideoTagRepository,
    private readonly resolveFolderForVideo?: FolderFilterResolver,
  ) {}

  async listByOwner(
    userId: string,
    sort: VideoListSort,
    filters?: VideoListFilters,
  ): Promise<VideoListReadModel[]> {
    const videos = await this.videos.findByOwner(userId);
    const tagsByVideoId = await this.loadTags(videos.map((video) => video.id));
    const folderFilter = filters?.folderFilter ?? { kind: "any" as const };

    return videos
      .filter((video) => this.matchesTagFilter(video, filters, tagsByVideoId))
      .filter((video) => this.matchesFolderFilter(video, folderFilter))
      .sort(toSort(sort))
      .map((video) => this.toReadModel(video, tagsByVideoId.get(video.id) ?? []));
  }

  async findNotificationFeedForUser(actorId: string, now: Date): Promise<NotificationFeedEntry[]> {
    const owned = await this.videos.findByOwner(actorId);
    const cutoff = now.getTime() - TERMINAL_WINDOW_MS;
    const eligible = owned.filter((video) => isFeedEligible(video, cutoff));
    return eligible.map((video) => this.toFeedEntry(video));
  }

  private async loadTags(
    videoIds: string[],
  ): Promise<Map<string, { id: string; name: string }[]>> {
    if (!this.videoTags || videoIds.length === 0) return new Map();
    return this.videoTags.findTagsForVideos(videoIds);
  }

  private matchesTagFilter(
    video: Video,
    filters: VideoListFilters | undefined,
    tagsByVideoId: Map<string, { id: string; name: string }[]>,
  ): boolean {
    const tagIds = filters?.tagIds;
    if (!tagIds || tagIds.length === 0) return true;
    const allowed = new Set(tagIds);
    const tags = tagsByVideoId.get(video.id) ?? [];
    return tags.some((tag) => allowed.has(tag.id));
  }

  private matchesFolderFilter(video: Video, filter: VideoFolderFilter): boolean {
    if (filter.kind === "any") return true;
    const folderId = this.resolveFolderForVideo
      ? this.resolveFolderForVideo(video.id)
      : video.folderId;
    if (filter.kind === "unfiled") return folderId === null;
    return folderId === filter.folderId;
  }

  private toReadModel(
    video: Video,
    tags: Array<{ id: string; name: string }>,
  ): VideoListReadModel {
    return {
      id: video.id,
      title: video.title,
      description: video.description,
      originalFilename: video.originalFilename,
      fileSizeBytes: video.fileSizeBytes,
      durationSeconds: video.durationSeconds,
      containerFormat: video.containerFormat,
      status: video.status,
      failureReason: video.failureReason,
      thumbnailUrl: video.thumbnailPath ? `${this.publicMediaPath}/thumbnails/${video.id}.jpg` : null,
      thumbnailState: video.thumbnailState,
      uploadedAt: video.uploadedAt.toISOString(),
      tags: [...tags].sort((left, right) => left.name.localeCompare(right.name)),
      folderId: video.folderId,
    };
  }

  private toFeedEntry(video: Video): NotificationFeedEntry {
    return toFeedEntryFromVideo(video, this.publicMediaPath);
  }
}

export function toFeedEntryFromVideo(
  video: Video,
  publicMediaPath: string,
): NotificationFeedEntry {
  const isTerminal = isTerminalStatus(video.status);
  return {
    id: video.id,
    title: video.title,
    thumbnailUrl:
      video.thumbnailState === "ready" && video.thumbnailPath
        ? `${publicMediaPath}/thumbnails/${video.id}.jpg`
        : null,
    thumbnailState: video.thumbnailState,
    status: video.status,
    stage: isTerminal ? null : video.currentStage,
    progressPercent: progressPercentFor(video.status),
    failureReason: video.failureReason,
    terminalAt: isTerminal ? video.updatedAt.toISOString() : null,
    uploadedAt: video.uploadedAt.toISOString(),
  };
}

function progressPercentFor(status: string): number {
  if (status === "ready") return 100;
  return 0;
}

function isActiveStatus(status: string): boolean {
  return (ACTIVE_STATUSES as readonly string[]).includes(status);
}

function isTerminalStatus(status: string): boolean {
  return (TERMINAL_STATUSES as readonly string[]).includes(status);
}

function isFeedEligible(video: Video, terminalCutoffMs: number): boolean {
  if (isActiveStatus(video.status)) return true;
  if (isTerminalStatus(video.status)) {
    return video.updatedAt.getTime() >= terminalCutoffMs;
  }
  return false;
}

function toSort(sort: VideoListSort): (left: Video, right: Video) => number {
  if (sort === "oldest") {
    return (left, right) => left.uploadedAt.getTime() - right.uploadedAt.getTime();
  }
  if (sort === "title-asc") {
    return (left, right) => left.title.localeCompare(right.title);
  }
  return (left, right) => right.uploadedAt.getTime() - left.uploadedAt.getTime();
}
