import {
  AdminAccessDeniedError,
  AdminSelfActionForbiddenError,
  UserNotFoundError,
} from "@/domain/user/errors";
import type { UserRepository } from "@/domain/user/user.repository";
import { UserId } from "@/domain/user/user-id.vo";
import type { SessionRepository } from "@/domain/session/session.repository";
import type { SuspendUserInput, SuspendUserOutput } from "./suspend-user.dto";

export class SuspendUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
  ) {}

  async execute(input: SuspendUserInput): Promise<SuspendUserOutput> {
    if (!input.actorIsAdmin) throw new AdminAccessDeniedError();
    if (input.actorId === input.targetUserId) throw new AdminSelfActionForbiddenError();

    const target = await this.users.findById(UserId.from(input.targetUserId));
    if (!target) throw new UserNotFoundError(input.targetUserId);

    if (target.status !== "suspended") {
      target.suspend(new Date());
      await this.users.save(target);
    }
    await this.sessions.deleteAllForUser(target.id);

    return {
      user: {
        id: target.id,
        status: "suspended",
        updatedAt: target.updatedAt.toISOString(),
      },
    };
  }
}
