import { z } from "zod";
import { AdminAccessDeniedError } from "@/domain/user/errors";
import { InvalidInputError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import {
  DEFAULT_ADMIN_USER_PAGE_SIZE,
  MAX_ADMIN_USER_PAGE_SIZE,
  MIN_ADMIN_USER_PAGE_SIZE,
} from "@/usecase/admin/list-admin-users.dto";
import type { ListAdminUsersUseCase } from "@/usecase/admin/list-admin-users.usecase";

const querySchema = z.object({
  search: z.string().trim().max(200).optional(),
  sortBy: z.string().optional(),
  sortDir: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  perPage: z.coerce
    .number()
    .int()
    .min(MIN_ADMIN_USER_PAGE_SIZE)
    .max(MAX_ADMIN_USER_PAGE_SIZE)
    .optional(),
});

export class ListAdminUsersHandler {
  constructor(private readonly useCase: ListAdminUsersUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new AdminAccessDeniedError();

    const parsed = querySchema.safeParse(toScalarQuery(req.query));
    if (!parsed.success) {
      throw new InvalidInputError(JSON.stringify(req.query), "search/sortBy/sortDir/page/perPage");
    }

    const output = await this.useCase.execute({
      actorId: user.id,
      actorIsAdmin: user.isAdmin,
      page: parsed.data.page ?? 1,
      pageSize: parsed.data.perPage ?? DEFAULT_ADMIN_USER_PAGE_SIZE,
      search: parsed.data.search,
      sortBy: parsed.data.sortBy,
      sortDir: parsed.data.sortDir,
    });
    return { status: 200, body: output };
  }
}

function toScalarQuery(query: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    out[key] = Array.isArray(value) ? value[0] : value;
  }
  return out;
}
