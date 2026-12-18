import { Email } from "@/domain/user/email.vo";
import { AccountSuspendedError, InvalidCredentialsError } from "@/domain/user/errors";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import type { UserRepository } from "@/domain/user/user.repository";
import { Session } from "@/domain/session/session.entity";
import type { SessionRepository } from "@/domain/session/session.repository";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { toAuthUserOutput, type AuthenticatedOutput } from "./auth-output.dto";
import type { LoginUserInput } from "./login-user.dto";

export class LoginUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly passwordHasher: PasswordHasherGateway,
    private readonly sessionTokens: SessionTokenGateway,
    private readonly sessionTtlMs: number,
  ) {}

  async execute(input: LoginUserInput): Promise<AuthenticatedOutput> {
    const email = Email.create(input.email);
    const user = await this.users.findByEmail(email);
    if (!user) throw new InvalidCredentialsError();

    const validPassword = await this.passwordHasher.verify({
      plaintext: input.password,
      hash: user.passwordHash,
    });
    if (!validPassword) throw new InvalidCredentialsError();
    if (user.status === "suspended") throw new AccountSuspendedError();

    const loggedInAt = new Date();
    user.recordSuccessfulLogin(loggedInAt);
    await this.users.save(user);

    const token = this.sessionTokens.generate();
    const expiresAt = new Date(loggedInAt.getTime() + this.sessionTtlMs);
    const session = Session.create({
      userId: user.id,
      tokenHash: this.sessionTokens.hash(token),
      expiresAt,
    });
    await this.sessions.save(session);

    return {
      user: toAuthUserOutput(user),
      session: { expiresAt: expiresAt.toISOString() },
      sessionToken: token,
    };
  }
}
