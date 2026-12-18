import { z } from "zod";
import { AdminAccessDeniedError } from "@/domain/user/errors";
import { InvalidInputError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { DeleteUserUseCase } from "@/usecase/admin/delete-user.usecase";

const bodySchema = z.object({ confirmEmail: z.string().min(1) });

export class DeleteUserHandler {
  constructor(private readonly useCase: DeleteUserUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new AdminAccessDeniedError();
    const targetUserId = req.params["id"];
    if (typeof targetUserId !== "string" || targetUserId.length === 0) {
      throw new InvalidInputError(String(targetUserId), "user id path parameter");
    }
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "{ confirmEmail: string }");
    }

    await this.useCase.execute({
      actorId: user.id,
      actorIsAdmin: user.isAdmin,
      targetUserId,
      confirmEmail: parsed.data.confirmEmail,
    });
    return { status: 204 };
  }
}
