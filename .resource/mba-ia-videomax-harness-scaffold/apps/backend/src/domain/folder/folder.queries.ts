export type FolderListReadModel = {
  id: string;
  name: string;
  videoCount: number;
};

export interface FolderQueries {
  /**
   * Returns every folder owned by the user with its current video count,
   * sorted alphabetically by name (case-insensitive).
   */
  listByOwner(userId: string): Promise<FolderListReadModel[]>;
}
