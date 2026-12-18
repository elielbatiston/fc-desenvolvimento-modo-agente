import { describe, expect, it } from "vitest";
import { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderListReadModel, FolderQueries } from "@/domain/folder/folder.queries";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import { RenameFolderUseCase } from "./rename-folder.usecase";

describe("RenameFolderUseCase", () => {
  it("renames_owned_folder", async () => {
    const { folders, queries } = setup([
      { userId: "user-1", name: "Courses" },
    ]);
    const folder = folders.all()[0]!;
    const useCase = new RenameFolderUseCase(folders, queries);

    const output = await useCase.execute({
      actorId: "user-1",
      folderId: folder.id,
      name: "Courses · NLP",
    });

    expect(output.folder.name).toBe("Courses · NLP");
  });

  it("returns_not_found_when_actor_does_not_own_folder", async () => {
    const { folders, queries } = setup([{ userId: "user-2", name: "Foreign" }]);
    const folder = folders.all()[0]!;
    const useCase = new RenameFolderUseCase(folders, queries);

    await expect(
      useCase.execute({ actorId: "user-1", folderId: folder.id, name: "Hijack" }),
    ).rejects.toMatchObject({ code: "folder_not_found" });
  });

  it("rejects_rename_to_duplicate_name_excluding_self", async () => {
    const { folders, queries } = setup([
      { userId: "user-1", name: "Courses" },
      { userId: "user-1", name: "Meetings" },
    ]);
    const courses = folders.all().find((folder) => folder.name === "Courses")!;
    const useCase = new RenameFolderUseCase(folders, queries);

    await expect(
      useCase.execute({ actorId: "user-1", folderId: courses.id, name: "Meetings" }),
    ).rejects.toMatchObject({ code: "duplicate_folder_name" });
  });

  it("allows_rename_to_same_name_with_different_casing", async () => {
    const { folders, queries } = setup([{ userId: "user-1", name: "Courses" }]);
    const folder = folders.all()[0]!;
    const useCase = new RenameFolderUseCase(folders, queries);

    const output = await useCase.execute({
      actorId: "user-1",
      folderId: folder.id,
      name: "COURSES",
    });

    expect(output.folder.name).toBe("COURSES");
  });
});

function setup(seed: Array<{ userId: string; name: string }>) {
  const folders = new FakeFolderRepository();
  for (const entry of seed) {
    void folders.save(Folder.create({ userId: entry.userId, name: entry.name }));
  }
  const queries = new FakeFolderQueries(folders);
  return { folders, queries };
}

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

class FakeFolderQueries implements FolderQueries {
  constructor(private readonly folders: FakeFolderRepository) {}

  listByOwner(userId: string): Promise<FolderListReadModel[]> {
    const owned = this.folders
      .all()
      .filter((folder) => folder.userId === userId)
      .map((folder) => ({ id: folder.id, name: folder.name, videoCount: 0 }))
      .sort((left, right) => left.name.toLowerCase().localeCompare(right.name.toLowerCase()));
    return Promise.resolve(owned);
  }
}
