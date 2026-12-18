export type CurrentUserReadModel = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  status: "active" | "suspended";
};

export interface UserQueries {
  findCurrentUserById(id: string): Promise<CurrentUserReadModel | null>;
}
