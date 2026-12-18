import type { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { readCookie, type SessionCookieConfig } from "@/infra/http/cookies";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

export class GetSessionHandler {
  constructor(
    private readonly getCurrentSession: GetCurrentSessionUseCase,
    private readonly sessionCookie: SessionCookieConfig,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const output = await this.getCurrentSession.execute({
      sessionToken: readCookie(req.headers, this.sessionCookie.name),
    });
    return { status: 200, body: output };
  }
}
