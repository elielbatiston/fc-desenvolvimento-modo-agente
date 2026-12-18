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

type DecimalLike = { toNumber(): number };

const ACTIVE_STATUSES = ["validating", "transcribing", "summarizing"];
const TERMINAL_STATUSES = ["ready", "failed"];
const TERMINAL_WINDOW_MS = 60 * 60 * 1000;

type TagRecord = {
  tag: { id: string; name: string };
};

type VideoListRecord = {
  id: string;
  title: string;
  description: string;
  originalFilename: string;
  fileSizeBytes: bigint | number;
  durationSeconds: DecimalLike | number | string | null;
  containerFormat: string;
  status: string;
  failureReason: string | null;
  thumbnailPath: string | null;
  thumbnailState: "ready" | "placeholder";
  uploadedAt: Date;
  videoTags: TagRecord[];
  folderId: string | null;
};

type NotificationFeedRecord = {
  id: string;
  title: string;
  thumbnailPath: string | null;
  thumbnailState: "ready" | "placeholder";
  status: string;
  currentStage: string | null;
  failureReason: string | null;
  uploadedAt: Date;
  updatedAt: Date;
};

type PrismaWhere = Record<string, unknown>;

type PrismaFeedWhere = {
  userId: string;
  OR?: Array<{ status?: { in: string[] }; AND?: Array<{ status?: { in: string[] }; updatedAt?: { gte: Date } }> }>;
};

type PrismaVideoListDelegate = {
  findMany(input: {
    where: PrismaWhere;
    orderBy: { uploadedAt: "desc" } | { uploadedAt: "asc" } | { title: "asc" };
    select: Record<string, unknown>;
  }): Promise<VideoListRecord[]>;
};

type PrismaVideoFeedDelegate = {
  findMany(input: {
    where: PrismaFeedWhere;
    orderBy: Array<{ uploadedAt: "desc" } | { updatedAt: "desc" }>;
    select: Record<keyof NotificationFeedRecord, true>;
  }): Promise<NotificationFeedRecord[]>;
};

export type PrismaVideoQueriesClient = {
  video: PrismaVideoListDelegate & PrismaVideoFeedDelegate;
};

export type FolderFilterResolver = (videoId: string) => string | null;

export class PrismaVideoQueries implements VideoQueries, NotificationFeedQueries {
  constructor(
    private readonly prisma: PrismaVideoQueriesClient,
    private readonly publicMediaPath: string,
    private readonly resolveFolderForVideo?: FolderFilterResolver,
  ) {}

  async listByOwner(
    userId: string,
    sort: VideoListSort,
    filters?: VideoListFilters,
  ): Promise<VideoListReadModel[]> {
    const folderFilter = filters?.folderFilter ?? { kind: "any" as const };
    const where: PrismaWhere = { userId };
    const tagIds = filters?.tagIds?.filter((tagId) => tagId.length > 0) ?? [];

    if (folderFilter.kind === "folder" && !this.resolveFolderForVideo) {
      where["folderId"] = folderFilter.folderId;
    }
    if (folderFilter.kind === "unfiled" && !this.resolveFolderForVideo) {
      where["folderId"] = null;
    }
    if (tagIds.length > 0) {
      where["videoTags"] = { some: { tagId: { in: tagIds } } };
    }

    const rows = await this.prisma.video.findMany({
      where,
      orderBy: toOrderBy(sort),
      select: {
        id: true,
        title: true,
        description: true,
        originalFilename: true,
        fileSizeBytes: true,
        durationSeconds: true,
        containerFormat: true,
        status: true,
        failureReason: true,
        thumbnailPath: true,
        thumbnailState: true,
        uploadedAt: true,
        videoTags: { select: { tag: { select: { id: true, name: true } } } },
        folderId: true,
      },
    });

    return rows
      .filter((row) => this.matchesFolderFilter(row.id, folderFilter))
      .map((row) => this.toReadModel(row));
  }

  private matchesFolderFilter(videoId: string, filter: VideoFolderFilter): boolean {
    if (!this.resolveFolderForVideo || filter.kind === "any") return true;
    const folderId = this.resolveFolderForVideo(videoId);
    if (filter.kind === "unfiled") return folderId === null;
    return folderId === filter.folderId;
  }

  async findNotificationFeedForUser(actorId: string, now: Date): Promise<NotificationFeedEntry[]> {
    const cutoff = new Date(now.getTime() - TERMINAL_WINDOW_MS);
    const rows = await this.prisma.video.findMany({
      where: {
        userId: actorId,
        OR: [
          { status: { in: ACTIVE_STATUSES } },
          { AND: [{ status: { in: TERMINAL_STATUSES } }, { updatedAt: { gte: cutoff } }] },
        ],
      },
      orderBy: [{ updatedAt: "desc" }, { uploadedAt: "desc" }],
      select: {
        id: true,
        title: true,
        thumbnailPath: true,
        thumbnailState: true,
        status: true,
        currentStage: true,
        failureReason: true,
        uploadedAt: true,
        updatedAt: true,
      },
    });
    return rows.map((row) => this.toFeedEntry(row));
  }

  private toReadModel(row: VideoListRecord): VideoListReadModel {
    const tags = row.videoTags
      .map((entry) => ({ id: entry.tag.id, name: entry.tag.name }))
      .sort((left, right) => left.name.localeCompare(right.name));
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      originalFilename: row.originalFilename,
      fileSizeBytes: Number(row.fileSizeBytes),
      durationSeconds: toDuration(row.durationSeconds),
      containerFormat: row.containerFormat,
      status: row.status,
      failureReason: row.failureReason,
      thumbnailUrl: row.thumbnailPath ? `${this.publicMediaPath}/thumbnails/${row.id}.jpg` : null,
      thumbnailState: row.thumbnailState,
      uploadedAt: row.uploadedAt.toISOString(),
      tags,
      folderId: row.folderId,
    };
  }

  private toFeedEntry(row: NotificationFeedRecord): NotificationFeedEntry {
    const isTerminal = TERMINAL_STATUSES.includes(row.status);
    return {
      id: row.id,
      title: row.title,
      thumbnailUrl:
        row.thumbnailState === "ready" && row.thumbnailPath
          ? `${this.publicMediaPath}/thumbnails/${row.id}.jpg`
          : null,
      thumbnailState: row.thumbnailState,
      status: row.status,
      stage: isTerminal ? null : row.currentStage,
      progressPercent: row.status === "ready" ? 100 : 0,
      failureReason: row.failureReason,
      terminalAt: isTerminal ? row.updatedAt.toISOString() : null,
      uploadedAt: row.uploadedAt.toISOString(),
    };
  }
}

function toOrderBy(sort: VideoListSort): { uploadedAt: "desc" } | { uploadedAt: "asc" } | { title: "asc" } {
  if (sort === "oldest") return { uploadedAt: "asc" };
  if (sort === "title-asc") return { title: "asc" };
  return { uploadedAt: "desc" };
}

function toDuration(value: DecimalLike | number | string | null): number | null {
  if (value === null) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}
