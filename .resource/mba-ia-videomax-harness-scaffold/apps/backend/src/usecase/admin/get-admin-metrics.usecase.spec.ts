import { describe, expect, it } from "vitest";
import type {
  AdminMetrics,
  AdminQueries,
  AdminUserListInput,
  AdminUserListPage,
  AdminUserSummary,
  AdminUserVideoArtifact,
} from "@/domain/admin/admin.queries";
import { GetAdminMetricsUseCase } from "./get-admin-metrics.usecase";

describe("GetAdminMetricsUseCase", () => {
  it("returns_total_users_and_total_videos", async () => {
    const queries = new FakeAdminQueries({ totalUsers: 27, totalVideos: 81 });
    const useCase = new GetAdminMetricsUseCase(queries);

    const output = await useCase.execute({ actorId: "admin-1", actorIsAdmin: true });

    expect(output).toEqual({ totalUsers: 27, totalVideos: 81 });
  });

  it("rejects_non_admin_with_admin_access_denied", async () => {
    const useCase = new GetAdminMetricsUseCase(new FakeAdminQueries({ totalUsers: 0, totalVideos: 0 }));

    await expect(
      useCase.execute({ actorId: "user-1", actorIsAdmin: false }),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});

class FakeAdminQueries implements AdminQueries {
  constructor(private readonly metrics: AdminMetrics) {}

  getMetrics(): Promise<AdminMetrics> {
    return Promise.resolve(this.metrics);
  }

  listUsers(_input: AdminUserListInput): Promise<AdminUserListPage> {
    return Promise.resolve({ items: [], page: 1, pageSize: 50, total: 0 });
  }

  findUserSummaryById(_id: string): Promise<AdminUserSummary | null> {
    return Promise.resolve(null);
  }

  countActiveAdminsExcluding(_id: string): Promise<number> {
    return Promise.resolve(0);
  }

  listVideoArtifactsByOwner(_userId: string): Promise<AdminUserVideoArtifact[]> {
    return Promise.resolve([]);
  }
}
