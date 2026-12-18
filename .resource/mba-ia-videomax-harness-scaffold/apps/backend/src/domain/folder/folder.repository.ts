import type { Folder } from "./folder.entity";
import type { FolderId } from "./folder-id.vo";

export interface FolderRepository {
  findById(id: FolderId): Promise<Folder | null>;
  findByOwnerAndNameLowercase(userId: string, nameLowercase: string): Promise<Folder | null>;
  save(folder: Folder): Promise<void>;
  /**
   * Atomically unfile every video pointing at this folder, then delete the folder row.
   * Returns true when the folder existed and was deleted; false when no row matched.
   */
  deleteAndUnfileVideos(id: FolderId): Promise<boolean>;
}
