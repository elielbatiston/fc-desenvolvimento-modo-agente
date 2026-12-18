import { describe, expect, it } from "vitest";
import { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import { DeleteFolderUseCase } from "./delete-folder.usecase";

describe("DeleteFolderUseCase", () => {
  it("deletes_folder_and_unfiles_its_videos_atomically", async () => {
    const folders = new FakeFolderRepository();
    const folder = Folder.create({ userId: "user-1", name: "Meetings" });
    await folders.save(folder);
    folders.recordAssociatedVideo(folder.id, "video-1");
    const useCase = new DeleteFolderUseCase(folders);

    const output = await useCase.execute({ actorId: "user-1", folderId: folder.id });

    expect(output.deleted).toBe(true);
    expect(folders.all()).toHaveLength(0);
    expect(folders.unfiledHandles).toEqual(["video-1"]);
  });

  it("returns_not_found_when_actor_does_not_own_folder", async () => {
    const folders = new FakeFolderRepository();
    const folder = Folder.create({ userId: "user-2", name: "Foreign" });
    await folders.save(folder);
    const useCase = new DeleteFolderUseCase(folders);

    await expect(
      useCase.execute({ actorId: "user-1", folderId: folder.id }),
    ).rejects.toMatchObject({ code: "folder_not_found" });
  });

  it("succeeds_when_folder_has_no_videos", async () => {
    const folders = new FakeFolderRepository();
    const folder = Folder.create({ userId: "user-1", name: "Empty" });
    await folders.save(folder);
    const useCase = new DeleteFolderUseCase(folders);

    const output = await useCase.execute({ actorId: "user-1", folderId: folder.id });

    expect(output.deleted).toBe(true);
    expect(folders.all()).toHaveLength(0);
    expect(folders.unfiledHandles).toEqual([]);
  });
});

class FakeFolderRepository implements FolderRepository {
  private readonly map = new Map<string, Folder>();
  private readonly associations = new Map<string, string[]>();
  unfiledHandles: string[] = [];

  recordAssociatedVideo(folderId: string, videoHandle: string): void {
    const list = this.associations.get(folderId) ?? [];
    list.push(videoHandle);
    this.associations.set(folderId, list);
  }

  findById(id: FolderId): Promise<Folder | null> {
    return Promise.resolve(this.map.get(id.value) ?? null);
  }

  findByOwnerAndNameLowercase(userId: string, nameLowercase: string): Promise<Folder | null> {
    const match = [...this.map.values()].find(
      (folder) => folder.userId === userId && folder.nameLowercase === nameLowercase,
    );
    return Promise.resolve(match ?? null);
  }

  save(folder: Folder): Promise<void> {
    this.map.set(folder.id, folder);
    return Promise.resolve();
  }

  deleteAndUnfileVideos(id: FolderId): Promise<boolean> {
    if (!this.map.has(id.value)) return Promise.resolve(false);
    const associated = this.associations.get(id.value) ?? [];
    this.unfiledHandles.push(...associated);
    this.associations.delete(id.value);
    this.map.delete(id.value);
    return Promise.resolve(true);
  }

  all(): Folder[] {
    return [...this.map.values()];
  }
}
