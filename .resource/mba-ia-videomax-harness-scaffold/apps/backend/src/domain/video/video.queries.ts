export type VideoListReadModel = {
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

export type VideoListSort = "recent" | "oldest" | "title-asc";

export type VideoFolderFilter =
  | { kind: "any" }
  | { kind: "folder"; folderId: string }
  | { kind: "unfiled" };

export type VideoListFilters = {
  folderFilter?: VideoFolderFilter;
  tagIds?: string[];
};

export interface VideoQueries {
  listByOwner(
    userId: string,
    sort: VideoListSort,
    filters?: VideoListFilters,
  ): Promise<VideoListReadModel[]>;
}
