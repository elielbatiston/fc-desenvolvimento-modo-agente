export type CreateTagInput = {
  actorId: string;
  name: string;
};

export type CreateTagOutput = {
  tag: {
    id: string;
    name: string;
    usageCount: number;
  };
};
