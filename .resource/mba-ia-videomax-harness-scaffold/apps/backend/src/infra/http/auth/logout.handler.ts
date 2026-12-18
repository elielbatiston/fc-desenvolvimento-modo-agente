import type { LogoutUserUseCase } from "@/usecase/auth/logout-user.usecase";
import {
  buildClearSessionCookie,
  readCookie,
  type SessionCookieConfig,
} from "@/infra/http/cookies";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

export class LogoutHandler {
  constructor(
    private readonly logoutUser: LogoutUserUseCase,
    private readonly sessionCookie: SessionCookieConfig,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    await this.logoutUser.execute({
      sessionToken: readCookie(req.headers, this.sessionCookie.name),
    });
    return {
      status: 204,
      headers: { "Set-Cookie": buildClearSessionCookie(this.sessionCookie) },
    };
  }
}
