export type AssignVideoToFolderInput = {
  actorId: string;
  videoId: string;
  folderId: string | null;
};

export type AssignVideoToFolderOutput = {
  video: {
    id: string;
    title: string;
    description: string;
    folderId: string | null;
    updatedAt: string;
  };
};
