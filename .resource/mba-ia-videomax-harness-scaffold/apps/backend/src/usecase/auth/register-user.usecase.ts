import { Email } from "@/domain/user/email.vo";
import { HashedPassword } from "@/domain/user/hashed-password.vo";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";
import { DuplicateEmailError } from "@/domain/user/errors";
import { User } from "@/domain/user/user.entity";
import type { UserRepository } from "@/domain/user/user.repository";
import { Session } from "@/domain/session/session.entity";
import type { SessionRepository } from "@/domain/session/session.repository";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import { toAuthUserOutput, type AuthenticatedOutput } from "./auth-output.dto";
import type { RegisterUserInput } from "./register-user.dto";

export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly passwordHasher: PasswordHasherGateway,
    private readonly sessionTokens: SessionTokenGateway,
    private readonly sessionTtlMs: number,
  ) {}

  async execute(input: RegisterUserInput): Promise<AuthenticatedOutput> {
    HashedPassword.assertPlaintextRules(input.password);
    const email = Email.create(input.email);
    const existing = await this.users.findByEmail(email);
    if (existing) throw new DuplicateEmailError(email.value);

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = User.create({ name: input.name, email: email.value, passwordHash });
    await this.users.save(user);

    const token = this.sessionTokens.generate();
    const expiresAt = new Date(Date.now() + this.sessionTtlMs);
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
