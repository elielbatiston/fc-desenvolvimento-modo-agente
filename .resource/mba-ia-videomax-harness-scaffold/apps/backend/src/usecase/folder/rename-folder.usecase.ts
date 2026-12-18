import {
  DuplicateFolderNameError,
  FolderNotFoundError,
} from "@/domain/folder/errors";
import { FolderId } from "@/domain/folder/folder-id.vo";
import { FolderName } from "@/domain/folder/folder-name.vo";
import type { FolderQueries } from "@/domain/folder/folder.queries";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import type { RenameFolderInput, RenameFolderOutput } from "./rename-folder.dto";

export class RenameFolderUseCase {
  constructor(
    private readonly folders: FolderRepository,
    private readonly folderQueries: FolderQueries,
  ) {}

  async execute(input: RenameFolderInput): Promise<RenameFolderOutput> {
    const folder = await this.folders.findById(FolderId.from(input.folderId));
    if (!folder || folder.userId !== input.actorId) {
      throw new FolderNotFoundError(input.folderId);
    }

    const newName = FolderName.create(input.name);
    if (newName.lowercase !== folder.nameLowercase) {
      const collision = await this.folders.findByOwnerAndNameLowercase(
        input.actorId,
        newName.lowercase,
      );
      if (collision && collision.id !== folder.id) {
        throw new DuplicateFolderNameError(input.name);
      }
    }

    folder.rename(newName.value);
    await this.folders.save(folder);
    const counts = await this.folderQueries.listByOwner(input.actorId);
    const entry = counts.find((row) => row.id === folder.id);
    return {
      folder: {
        id: folder.id,
        name: folder.name,
        videoCount: entry?.videoCount ?? 0,
      },
    };
  }
}
