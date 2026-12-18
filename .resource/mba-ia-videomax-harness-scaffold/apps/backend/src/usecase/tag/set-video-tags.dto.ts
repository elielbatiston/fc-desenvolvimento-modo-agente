export type SetVideoTagsInput = {
  actorId: string;
  videoId: string;
  tagIds: string[];
  newTagNames: string[];
};

export type SetVideoTagsOutput = {
  tags: Array<{ id: string; name: string }>;
};
