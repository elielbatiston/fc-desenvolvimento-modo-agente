export type TagListReadModel = {
  id: string;
  name: string;
  usageCount: number;
};

export interface TagQueries {
  listForUserWithUsage(userId: string): Promise<TagListReadModel[]>;
}
