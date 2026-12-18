import { z } from "zod";
import { InvalidInputError } from "@/domain/_shared/errors";
import type { RegisterUserUseCase } from "@/usecase/auth/register-user.usecase";
import { buildSessionCookie, type SessionCookieConfig } from "@/infra/http/cookies";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

const registerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export class RegisterHandler {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly sessionCookie: SessionCookieConfig,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const input = registerSchema.safeParse(req.body);
    if (!input.success) throw new InvalidInputError(JSON.stringify(req.body), "name, email, and password");

    const output = await this.registerUser.execute(input.data);
    return {
      status: 201,
      body: { user: output.user, session: output.session },
      headers: { "Set-Cookie": buildSessionCookie(output.sessionToken, this.sessionCookie) },
    };
  }
}
