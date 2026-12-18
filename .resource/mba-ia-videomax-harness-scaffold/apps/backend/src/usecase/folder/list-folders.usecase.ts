import type { FolderQueries } from "@/domain/folder/folder.queries";
import type { ListFoldersInput, ListFoldersOutput } from "./list-folders.dto";

export class ListFoldersUseCase {
  constructor(private readonly folders: FolderQueries) {}

  async execute(input: ListFoldersInput): Promise<ListFoldersOutput> {
    const folders = await this.folders.listByOwner(input.actorId);
    return { folders };
  }
}
