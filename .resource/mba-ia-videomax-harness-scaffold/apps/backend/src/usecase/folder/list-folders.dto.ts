import type { PageInput } from "@/domain/_shared/pagination";
import type { FolderListReadModel } from "@/domain/folder/folder.queries";

export type ListFoldersInput = PageInput & {
  actorId: string;
};

export type ListFoldersOutput = {
  folders: FolderListReadModel[];
};
