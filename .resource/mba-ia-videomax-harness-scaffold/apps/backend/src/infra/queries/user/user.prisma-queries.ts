import type { CurrentUserReadModel, UserQueries } from "@/domain/user/user.queries";

type PrismaCurrentUserRow = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  status: string;
};

type PrismaUserProjectionDelegate = {
  findUnique(input: {
    where: { id: string };
    select: { id: true; name: true; email: true; isAdmin: true; status: true };
  }): Promise<PrismaCurrentUserRow | null>;
};

export type PrismaUserQueriesClient = {
  user: PrismaUserProjectionDelegate;
};

export class PrismaUserQueries implements UserQueries {
  constructor(private readonly prisma: PrismaUserQueriesClient) {}

  async findCurrentUserById(id: string): Promise<CurrentUserReadModel | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, isAdmin: true, status: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      isAdmin: row.isAdmin,
      status: toStatus(row.status),
    };
  }
}

function toStatus(value: string): "active" | "suspended" {
  if (value === "active" || value === "suspended") return value;
  throw new Error(`Invalid user status "${value}". Expected active or suspended.`);
}
