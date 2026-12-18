import type { VideoQueries } from "@/domain/video/video.queries";
import { toVideoListSort, type ListMyVideosInput, type ListMyVideosOutput } from "./list-my-videos.dto";

export class ListMyVideosUseCase {
  constructor(private readonly videos: VideoQueries) {}

  async execute(input: ListMyVideosInput): Promise<ListMyVideosOutput> {
    const filters = {
      folderFilter: input.folderFilter ?? { kind: "any" as const },
      ...(input.tagIds !== undefined && input.tagIds.length > 0 ? { tagIds: input.tagIds } : {}),
    };
    const videos = await this.videos.listByOwner(
      input.actorId,
      toVideoListSort(input.sort),
      filters,
    );
    return { videos };
  }
}
