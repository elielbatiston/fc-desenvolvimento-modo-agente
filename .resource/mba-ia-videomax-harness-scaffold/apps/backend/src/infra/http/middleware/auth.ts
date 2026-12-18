import type { HttpRequest } from "@/infra/http/types";
import type { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { readCookie, type SessionCookieConfig } from "@/infra/http/cookies";

export type AuthenticatedUser = {
  id: string;
  isAdmin: boolean;
};

export function currentUser(req: HttpRequest): AuthenticatedUser | undefined {
  return req.user;
}

export class SessionAuthMiddleware {
  constructor(
    private readonly getCurrentSession: GetCurrentSessionUseCase,
    private readonly sessionCookie: SessionCookieConfig,
  ) {}

  async resolve(req: HttpRequest): Promise<AuthenticatedUser | undefined> {
    const session = await this.getCurrentSession.execute({
      sessionToken: readCookie(req.headers, this.sessionCookie.name),
    });
    if (!session.authenticated) return undefined;
    return { id: session.user.id, isAdmin: session.user.isAdmin };
  }
}
