import type { SessionRepository } from "@/domain/session/session.repository";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import type { LogoutUserInput, LogoutUserOutput } from "./logout-user.dto";

export class LogoutUserUseCase {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly sessionTokens: SessionTokenGateway,
  ) {}

  async execute(input: LogoutUserInput): Promise<LogoutUserOutput> {
    if (!input.sessionToken) return { loggedOut: true };

    const tokenHash = this.sessionTokens.hash(input.sessionToken);
    const session = await this.sessions.findByTokenHash(tokenHash);
    if (!session) return { loggedOut: true };

    session.revoke(new Date());
    await this.sessions.save(session);
    return { loggedOut: true };
  }
}
