export type CreateFolderInput = {
  actorId: string;
  name: string;
};

export type CreateFolderOutput = {
  folder: {
    id: string;
    name: string;
    videoCount: number;
  };
};
