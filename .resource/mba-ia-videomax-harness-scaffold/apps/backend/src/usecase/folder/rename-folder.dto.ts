export type RenameFolderInput = {
  actorId: string;
  folderId: string;
  name: string;
};

export type RenameFolderOutput = {
  folder: {
    id: string;
    name: string;
    videoCount: number;
  };
};
