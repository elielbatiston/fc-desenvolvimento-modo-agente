export type RenameTagInput = {
  actorId: string;
  tagId: string;
  name: string;
};

export type RenameTagOutput = {
  tag: {
    id: string;
    name: string;
  };
};
