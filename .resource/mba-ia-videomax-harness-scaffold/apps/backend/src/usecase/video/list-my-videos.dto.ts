import type { PageInput } from "@/domain/_shared/pagination";
import type {
  VideoFolderFilter,
  VideoListReadModel,
  VideoListSort,
} from "@/domain/video/video.queries";

export type ListMyVideosInput = PageInput & {
  actorId: string;
  sort?: string;
  folderFilter?: VideoFolderFilter;
  tagIds?: string[];
};

export type ListMyVideosOutput = {
  videos: VideoListReadModel[];
};

export function toVideoListSort(value: string | undefined): VideoListSort {
  if (value === "oldest" || value === "title-asc") return value;
  return "recent";
}

export function toFolderFilter(value: string | undefined): VideoFolderFilter {
  if (typeof value !== "string" || value.length === 0) return { kind: "any" };
  if (value === "unfiled") return { kind: "unfiled" };
  return { kind: "folder", folderId: value };
}
