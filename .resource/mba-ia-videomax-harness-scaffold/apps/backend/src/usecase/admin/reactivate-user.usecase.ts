import {
  AdminAccessDeniedError,
  AdminSelfActionForbiddenError,
  UserNotFoundError,
} from "@/domain/user/errors";
import type { UserRepository } from "@/domain/user/user.repository";
import { UserId } from "@/domain/user/user-id.vo";
import type { ReactivateUserInput, ReactivateUserOutput } from "./reactivate-user.dto";

export class ReactivateUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(input: ReactivateUserInput): Promise<ReactivateUserOutput> {
    if (!input.actorIsAdmin) throw new AdminAccessDeniedError();
    if (input.actorId === input.targetUserId) throw new AdminSelfActionForbiddenError();

    const target = await this.users.findById(UserId.from(input.targetUserId));
    if (!target) throw new UserNotFoundError(input.targetUserId);

    if (target.status !== "active") {
      target.reactivate(new Date());
      await this.users.save(target);
    }

    return {
      user: {
        id: target.id,
        status: "active",
        updatedAt: target.updatedAt.toISOString(),
      },
    };
  }
}
