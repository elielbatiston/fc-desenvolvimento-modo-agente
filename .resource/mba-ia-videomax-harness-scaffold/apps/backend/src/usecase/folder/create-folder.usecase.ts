import { DuplicateFolderNameError } from "@/domain/folder/errors";
import { Folder } from "@/domain/folder/folder.entity";
import { FolderName } from "@/domain/folder/folder-name.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import type { CreateFolderInput, CreateFolderOutput } from "./create-folder.dto";

export class CreateFolderUseCase {
  constructor(private readonly folders: FolderRepository) {}

  async execute(input: CreateFolderInput): Promise<CreateFolderOutput> {
    const name = FolderName.create(input.name);
    const existing = await this.folders.findByOwnerAndNameLowercase(
      input.actorId,
      name.lowercase,
    );
    if (existing) throw new DuplicateFolderNameError(input.name);

    const folder = Folder.create({ userId: input.actorId, name: name.value });
    await this.folders.save(folder);
    return {
      folder: { id: folder.id, name: folder.name, videoCount: 0 },
    };
  }
}
