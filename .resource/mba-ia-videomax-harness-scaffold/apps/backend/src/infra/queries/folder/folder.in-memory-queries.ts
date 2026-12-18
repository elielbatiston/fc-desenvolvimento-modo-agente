import type { FolderListReadModel, FolderQueries } from "@/domain/folder/folder.queries";
import type { InMemoryFolderRepository } from "@/infra/repository/folder/folder.in-memory-repository";
import type { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";

export class InMemoryFolderQueries implements FolderQueries {
  constructor(
    private readonly folders: InMemoryFolderRepository,
    private readonly videos: InMemoryVideoRepository,
  ) {}

  async listByOwner(userId: string): Promise<FolderListReadModel[]> {
    const owned = this.folders.all().filter((folder) => folder.userId === userId);
    const ownerVideos = await this.videos.findByOwner(userId);
    const counts = new Map<string, number>();
    for (const video of ownerVideos) {
      if (video.folderId === null) continue;
      counts.set(video.folderId, (counts.get(video.folderId) ?? 0) + 1);
    }
    return owned
      .slice()
      .sort((left, right) => left.nameLowercase.localeCompare(right.nameLowercase))
      .map((folder) => ({
        id: folder.id,
        name: folder.name,
        videoCount: counts.get(folder.id) ?? 0,
      }));
  }
}
