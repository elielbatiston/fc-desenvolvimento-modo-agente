import type { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import type { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";

export class InMemoryFolderRepository implements FolderRepository {
  private readonly folders = new Map<string, Folder>();

  constructor(
    private readonly videos?: InMemoryVideoRepository,
    initialFolders: Folder[] = [],
  ) {
    for (const folder of initialFolders) this.folders.set(folder.id, folder);
  }

  findById(id: FolderId): Promise<Folder | null> {
    return Promise.resolve(this.folders.get(id.value) ?? null);
  }

  findByOwnerAndNameLowercase(userId: string, nameLowercase: string): Promise<Folder | null> {
    const match = [...this.folders.values()].find(
      (folder) => folder.userId === userId && folder.nameLowercase === nameLowercase,
    );
    return Promise.resolve(match ?? null);
  }

  save(folder: Folder): Promise<void> {
    this.folders.set(folder.id, folder);
    return Promise.resolve();
  }

  async deleteAndUnfileVideos(id: FolderId): Promise<boolean> {
    const folder = this.folders.get(id.value);
    if (!folder) return false;
    if (this.videos) {
      const owned = await this.videos.findByOwner(folder.userId);
      for (const video of owned) {
        if (video.folderId === id.value) {
          video.assignToFolder(null);
          await this.videos.save(video);
        }
      }
    }
    this.folders.delete(id.value);
    return true;
  }

  all(): Folder[] {
    return [...this.folders.values()];
  }
}
