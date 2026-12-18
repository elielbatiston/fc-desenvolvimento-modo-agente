import { describe, expect, it } from "vitest";
import type { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import { CreateFolderUseCase } from "./create-folder.usecase";

describe("CreateFolderUseCase", () => {
  it("creates_folder_with_valid_name", async () => {
    const folders = new FakeFolderRepository();
    const useCase = new CreateFolderUseCase(folders);

    const output = await useCase.execute({ actorId: "user-1", name: "Travel" });

    expect(output.folder.name).toBe("Travel");
    expect(output.folder.videoCount).toBe(0);
    expect(typeof output.folder.id).toBe("string");
    expect(folders.all()).toHaveLength(1);
  });

  it("rejects_duplicate_name_case_insensitive", async () => {
    const folders = new FakeFolderRepository();
    const useCase = new CreateFolderUseCase(folders);
    await useCase.execute({ actorId: "user-1", name: "Courses" });

    await expect(useCase.execute({ actorId: "user-1", name: "courses" })).rejects.toMatchObject({
      code: "duplicate_folder_name",
    });
    expect(folders.all()).toHaveLength(1);
  });

  it("rejects_invalid_name", async () => {
    const folders = new FakeFolderRepository();
    const useCase = new CreateFolderUseCase(folders);

    await expect(useCase.execute({ actorId: "user-1", name: "   " })).rejects.toMatchObject({
      code: "invalid_folder_name",
    });
  });

  it("allows_same_name_for_different_users", async () => {
    const folders = new FakeFolderRepository();
    const useCase = new CreateFolderUseCase(folders);

    await useCase.execute({ actorId: "user-1", name: "Courses" });
    const output = await useCase.execute({ actorId: "user-2", name: "Courses" });

    expect(output.folder.name).toBe("Courses");
    expect(folders.all()).toHaveLength(2);
  });
});

class FakeFolderRepository implements FolderRepository {
  private readonly map = new Map<string, Folder>();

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
    return Promise.resolve(this.map.delete(id.value));
  }

  all(): Folder[] {
    return [...this.map.values()];
  }
}
