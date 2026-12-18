import { describe, expect, it } from "vitest";
import type { FolderListReadModel, FolderQueries } from "@/domain/folder/folder.queries";
import { ListFoldersUseCase } from "./list-folders.usecase";

describe("ListFoldersUseCase", () => {
  it("lists_folders_alphabetically_with_video_counts", async () => {
    const queries = new FakeFolderQueries({
      "user-1": [
        { id: "f1", name: "Archive", videoCount: 0 },
        { id: "f2", name: "Courses", videoCount: 2 },
        { id: "f3", name: "Meetings", videoCount: 1 },
      ],
    });
    const useCase = new ListFoldersUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 200 });

    expect(output.folders.map((folder) => folder.name)).toEqual(["Archive", "Courses", "Meetings"]);
    expect(output.folders.find((folder) => folder.name === "Courses")?.videoCount).toBe(2);
  });

  it("returns_empty_array_when_user_has_no_folders", async () => {
    const queries = new FakeFolderQueries({});
    const useCase = new ListFoldersUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 200 });

    expect(output.folders).toEqual([]);
  });
});

class FakeFolderQueries implements FolderQueries {
  constructor(private readonly data: Record<string, FolderListReadModel[]>) {}

  listByOwner(userId: string): Promise<FolderListReadModel[]> {
    return Promise.resolve(this.data[userId] ?? []);
  }
}
