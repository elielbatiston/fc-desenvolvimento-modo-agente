import type {
  UserPreferenceQueries,
  UserPreferenceReadModel,
} from "@/domain/user-preference/user-preference.queries";

type UserPreferenceRecord = {
  libraryViewMode: "grid" | "list";
};

type PrismaUserPreferenceQueriesDelegate = {
  findUnique(input: {
    where: { userId: string };
    select: Record<keyof UserPreferenceRecord, true>;
  }): Promise<UserPreferenceRecord | null>;
};

export type PrismaUserPreferenceQueriesClient = {
  userPreference: PrismaUserPreferenceQueriesDelegate;
};

export class PrismaUserPreferenceQueries implements UserPreferenceQueries {
  constructor(private readonly prisma: PrismaUserPreferenceQueriesClient) {}

  async getByUser(userId: string): Promise<UserPreferenceReadModel> {
    const row = await this.prisma.userPreference.findUnique({
      where: { userId },
      select: { libraryViewMode: true },
    });
    return { libraryViewMode: row?.libraryViewMode ?? "grid" };
  }
}
