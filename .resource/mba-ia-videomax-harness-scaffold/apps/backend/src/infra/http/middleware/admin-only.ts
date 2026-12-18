import { AdminAccessDeniedError } from "@/domain/user/errors";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { SessionAuthMiddleware } from "./auth";

export class AdminOnlyMiddleware {
  constructor(private readonly auth: SessionAuthMiddleware) {}

  async resolve(req: HttpRequest): Promise<{ id: string; isAdmin: boolean }> {
    const user = await this.auth.resolve(req);
    if (!user || !user.isAdmin) throw new AdminAccessDeniedError();
    return user;
  }
}

export function adminGateResponse(): HttpResponse {
  const error = new AdminAccessDeniedError();
  return { status: error.status, body: { code: error.code, message: error.message } };
}
