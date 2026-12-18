import type { AdminCleanupGateway } from "@/domain/admin/admin-cleanup.gateway";
import type { AdminQueries } from "@/domain/admin/admin.queries";
import {
  AdminAccessDeniedError,
  AdminSelfActionForbiddenError,
  ConfirmEmailMismatchError,
  LastAdminCannotBeDeletedError,
  UserNotFoundError,
} from "@/domain/user/errors";
import type { UserRepository } from "@/domain/user/user.repository";
import { UserId } from "@/domain/user/user-id.vo";
import type { DeleteUserInput, DeleteUserOutput } from "./delete-user.dto";

export class DeleteUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly queries: AdminQueries,
    private readonly cleanup: AdminCleanupGateway,
  ) {}

  async execute(input: DeleteUserInput): Promise<DeleteUserOutput> {
    if (!input.actorIsAdmin) throw new AdminAccessDeniedError();

    const target = await this.queries.findUserSummaryById(input.targetUserId);
    if (!target) throw new UserNotFoundError(input.targetUserId);
    if (input.confirmEmail !== target.email) {
      throw new ConfirmEmailMismatchError(input.confirmEmail, target.email);
    }

    // The last-admin guardrail must fire before the self-action guardrail when
    // both apply (an admin attempting to delete the only remaining admin —
    // which is necessarily themselves). The contract pins this tie-break:
    // API-DELETE-05 expects 409 last_admin_cannot_be_deleted, not 400 self-action.
    if (target.isAdmin) {
      const remainingAdmins = await this.queries.countActiveAdminsExcluding(target.id);
      if (remainingAdmins === 0) throw new LastAdminCannotBeDeletedError();
    }

    if (input.actorId === input.targetUserId) throw new AdminSelfActionForbiddenError();

    const artifacts = await this.queries.listVideoArtifactsByOwner(target.id);
    await this.users.delete(UserId.from(target.id));
    await this.cleanup.cleanupVideoArtifacts({
      userId: target.id,
      targets: artifacts,
    });

    return { deletedUserId: target.id };
  }
}
