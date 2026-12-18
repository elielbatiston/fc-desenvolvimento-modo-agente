import { FolderNotFoundError } from "@/domain/folder/errors";
import { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import type { DeleteFolderInput, DeleteFolderOutput } from "./delete-folder.dto";

export class DeleteFolderUseCase {
  constructor(private readonly folders: FolderRepository) {}

  async execute(input: DeleteFolderInput): Promise<DeleteFolderOutput> {
    const id = FolderId.from(input.folderId);
    const folder = await this.folders.findById(id);
    if (!folder || folder.userId !== input.actorId) {
      throw new FolderNotFoundError(input.folderId);
    }
    const removed = await this.folders.deleteAndUnfileVideos(id);
    if (!removed) throw new FolderNotFoundError(input.folderId);
    return { deleted: true };
  }
}
