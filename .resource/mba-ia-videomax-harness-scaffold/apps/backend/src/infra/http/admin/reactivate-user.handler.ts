import { AdminAccessDeniedError } from "@/domain/user/errors";
import { InvalidInputError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { ReactivateUserUseCase } from "@/usecase/admin/reactivate-user.usecase";

export class ReactivateUserHandler {
  constructor(private readonly useCase: ReactivateUserUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new AdminAccessDeniedError();
    const targetUserId = req.params["id"];
    if (typeof targetUserId !== "string" || targetUserId.length === 0) {
      throw new InvalidInputError(String(targetUserId), "user id path parameter");
    }

    const output = await this.useCase.execute({
      actorId: user.id,
      actorIsAdmin: user.isAdmin,
      targetUserId,
    });
    return { status: 200, body: output };
  }
}
