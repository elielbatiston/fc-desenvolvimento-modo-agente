import type { SessionRepository } from "@/domain/session/session.repository";
import type { SessionTokenGateway } from "@/domain/session/session-token.gateway";
import type { UserQueries } from "@/domain/user/user.queries";
import { toAuthUserOutput } from "./auth-output.dto";
import type { GetCurrentSessionInput, GetCurrentSessionOutput } from "./get-current-session.dto";

export class GetCurrentSessionUseCase {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly users: UserQueries,
    private readonly sessionTokens: SessionTokenGateway,
  ) {}

  async execute(input: GetCurrentSessionInput): Promise<GetCurrentSessionOutput> {
    if (!input.sessionToken) return { authenticated: false };

    const tokenHash = this.sessionTokens.hash(input.sessionToken);
    const session = await this.sessions.findByTokenHash(tokenHash);
    if (!session?.isActive(new Date())) return { authenticated: false };

    const user = await this.users.findCurrentUserById(session.userId);
    if (!user) return { authenticated: false };
    if (user.status === "suspended") return { authenticated: false };

    return { authenticated: true, user: toAuthUserOutput(user) };
  }
}
