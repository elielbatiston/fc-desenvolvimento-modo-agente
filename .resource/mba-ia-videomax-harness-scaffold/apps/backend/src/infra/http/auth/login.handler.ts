import { z } from "zod";
import { InvalidInputError } from "@/domain/_shared/errors";
import type { LoginUserUseCase } from "@/usecase/auth/login-user.usecase";
import { buildSessionCookie, type SessionCookieConfig } from "@/infra/http/cookies";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export class LoginHandler {
  constructor(
    private readonly loginUser: LoginUserUseCase,
    private readonly sessionCookie: SessionCookieConfig,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const input = loginSchema.safeParse(req.body);
    if (!input.success) throw new InvalidInputError(JSON.stringify(req.body), "email and password");

    const output = await this.loginUser.execute(input.data);
    return {
      status: 200,
      body: { user: output.user, session: output.session },
      headers: { "Set-Cookie": buildSessionCookie(output.sessionToken, this.sessionCookie) },
    };
  }
}
