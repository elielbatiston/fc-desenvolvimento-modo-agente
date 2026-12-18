import { describe, expect, it } from "vitest";
import type {
  AdminCleanupGateway,
  AdminCleanupReport,
  AdminCleanupTarget,
} from "@/domain/admin/admin-cleanup.gateway";
import type {
  AdminMetrics,
  AdminQueries,
  AdminUserListInput,
  AdminUserListPage,
  AdminUserSummary,
  AdminUserVideoArtifact,
} from "@/domain/admin/admin.queries";
import type { Email } from "@/domain/user/email.vo";
import { User } from "@/domain/user/user.entity";
import type { UserId } from "@/domain/user/user-id.vo";
import type { UserRepository } from "@/domain/user/user.repository";
import { DeleteUserUseCase } from "./delete-user.usecase";

describe("DeleteUserUseCase", () => {
  it("deletes_user_and_invokes_filesystem_cleanup", async () => {
    const target = User.create({ name: "Target", email: "del@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const queries = new FakeAdminQueries({
      summary: {
        id: target.id,
        email: "del@example.com",
        isAdmin: false,
        status: "active",
      },
      remainingAdmins: 1,
      artifacts: [
        { videoId: "v1", storagePath: "/tmp/v1/original.mp4", thumbnailPath: "/tmp/v1/thumb.jpg" },
      ],
    });
    const cleanup = new RecordingCleanupGateway();
    const useCase = new DeleteUserUseCase(users, queries, cleanup);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      targetUserId: target.id,
      confirmEmail: "del@example.com",
    });

    expect(output.deletedUserId).toBe(target.id);
    expect(users.byId(target.id)).toBeUndefined();
    expect(cleanup.lastInput?.userId).toBe(target.id);
    expect(cleanup.lastInput?.targets).toHaveLength(1);
  });

  it("rejects_self_delete_with_admin_self_action_forbidden", async () => {
    // Use a non-admin self-target so the last-admin guardrail does not fire;
    // the self-action guardrail must still reject the delete.
    const target = User.create({ name: "Self", email: "self@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const queries = new FakeAdminQueries({
      summary: { id: target.id, email: "self@example.com", isAdmin: false, status: "active" },
      remainingAdmins: 1,
      artifacts: [],
    });
    const useCase = new DeleteUserUseCase(users, queries, new RecordingCleanupGateway());

    await expect(
      useCase.execute({
        actorId: target.id,
        actorIsAdmin: true,
        targetUserId: target.id,
        confirmEmail: "self@example.com",
      }),
    ).rejects.toMatchObject({ code: "admin_self_action_forbidden" });
    expect(users.byId(target.id)).toBeDefined();
  });

  it("rejects_when_confirm_email_does_not_match", async () => {
    const target = User.create({ name: "T", email: "real@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const queries = new FakeAdminQueries({
      summary: { id: target.id, email: "real@example.com", isAdmin: false, status: "active" },
      remainingAdmins: 1,
      artifacts: [],
    });
    const useCase = new DeleteUserUseCase(users, queries, new RecordingCleanupGateway());

    await expect(
      useCase.execute({
        actorId: "admin-1",
        actorIsAdmin: true,
        targetUserId: target.id,
        confirmEmail: "wrong@example.com",
      }),
    ).rejects.toMatchObject({ code: "confirm_email_mismatch" });
    expect(users.byId(target.id)).toBeDefined();
  });

  it("rejects_when_target_is_the_last_admin", async () => {
    const target = User.create({ name: "Admin", email: "admin@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const queries = new FakeAdminQueries({
      summary: { id: target.id, email: "admin@example.com", isAdmin: true, status: "active" },
      remainingAdmins: 0,
      artifacts: [],
    });
    const useCase = new DeleteUserUseCase(users, queries, new RecordingCleanupGateway());

    await expect(
      useCase.execute({
        actorId: "other-admin",
        actorIsAdmin: true,
        targetUserId: target.id,
        confirmEmail: "admin@example.com",
      }),
    ).rejects.toMatchObject({ code: "last_admin_cannot_be_deleted" });
    expect(users.byId(target.id)).toBeDefined();
  });

  it("rejects_non_admin_actor", async () => {
    const useCase = new DeleteUserUseCase(
      new FakeUserRepository(),
      new FakeAdminQueries({}),
      new RecordingCleanupGateway(),
    );

    await expect(
      useCase.execute({ actorId: "a", actorIsAdmin: false, targetUserId: "b", confirmEmail: "" }),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("best_effort_filesystem_cleanup_logs_on_failure_but_succeeds", async () => {
    const target = User.create({ name: "Target", email: "fail@example.com", passwordHash: "hash" });
    const users = new FakeUserRepository([target]);
    const queries = new FakeAdminQueries({
      summary: { id: target.id, email: "fail@example.com", isAdmin: false, status: "active" },
      remainingAdmins: 1,
      artifacts: [
        { videoId: "v1", storagePath: "/tmp/v1/original.mp4", thumbnailPath: "/tmp/v1/thumb.jpg" },
      ],
    });
    const cleanup = new FailingCleanupGateway();
    const useCase = new DeleteUserUseCase(users, queries, cleanup);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      targetUserId: target.id,
      confirmEmail: "fail@example.com",
    });

    expect(output.deletedUserId).toBe(target.id);
    expect(users.byId(target.id)).toBeUndefined();
    expect(cleanup.invoked).toBe(true);
  });
});

class FakeUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  constructor(initial: User[] = []) {
    for (const user of initial) this.users.set(user.id, user);
  }

  findById(id: UserId): Promise<User | null> {
    return Promise.resolve(this.users.get(id.value) ?? null);
  }

  findByEmail(_email: Email): Promise<User | null> {
    return Promise.resolve(null);
  }

  save(user: User): Promise<void> {
    this.users.set(user.id, user);
    return Promise.resolve();
  }

  delete(id: UserId): Promise<void> {
    this.users.delete(id.value);
    return Promise.resolve();
  }

  byId(id: string): User | undefined {
    return this.users.get(id);
  }
}

type FakeAdminQueriesProps = {
  summary?: AdminUserSummary | null;
  remainingAdmins?: number;
  artifacts?: AdminUserVideoArtifact[];
};

class FakeAdminQueries implements AdminQueries {
  constructor(private readonly props: FakeAdminQueriesProps) {}

  getMetrics(): Promise<AdminMetrics> {
    return Promise.resolve({ totalUsers: 0, totalVideos: 0 });
  }

  listUsers(_input: AdminUserListInput): Promise<AdminUserListPage> {
    return Promise.resolve({ items: [], page: 1, pageSize: 50, total: 0 });
  }

  findUserSummaryById(_id: string): Promise<AdminUserSummary | null> {
    return Promise.resolve(this.props.summary ?? null);
  }

  countActiveAdminsExcluding(_id: string): Promise<number> {
    return Promise.resolve(this.props.remainingAdmins ?? 1);
  }

  listVideoArtifactsByOwner(_userId: string): Promise<AdminUserVideoArtifact[]> {
    return Promise.resolve(this.props.artifacts ?? []);
  }
}

class RecordingCleanupGateway implements AdminCleanupGateway {
  lastInput: { userId: string; targets: AdminCleanupTarget[] } | null = null;

  cleanupVideoArtifacts(input: {
    userId: string;
    targets: AdminCleanupTarget[];
  }): Promise<AdminCleanupReport> {
    this.lastInput = input;
    return Promise.resolve({ userId: input.userId, attempted: input.targets.length, failed: [] });
  }
}

class FailingCleanupGateway implements AdminCleanupGateway {
  invoked = false;

  cleanupVideoArtifacts(input: {
    userId: string;
    targets: AdminCleanupTarget[];
  }): Promise<AdminCleanupReport> {
    this.invoked = true;
    return Promise.resolve({
      userId: input.userId,
      attempted: input.targets.length,
      failed: input.targets.map((target) => ({
        path: target.storagePath,
        videoId: target.videoId,
        reason: "ENOENT",
      })),
    });
  }
}
