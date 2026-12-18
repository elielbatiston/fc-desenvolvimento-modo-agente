import { AdminAccessDeniedError } from "@/domain/user/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { GetAdminMetricsUseCase } from "@/usecase/admin/get-admin-metrics.usecase";

export class GetAdminMetricsHandler {
  constructor(private readonly useCase: GetAdminMetricsUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new AdminAccessDeniedError();

    const output = await this.useCase.execute({ actorId: user.id, actorIsAdmin: user.isAdmin });
    return { status: 200, body: output };
  }
}
