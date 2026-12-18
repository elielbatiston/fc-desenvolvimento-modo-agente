import { describe, expect, it } from "vitest";
import type {
  AdminMetrics,
  AdminQueries,
  AdminUserListInput,
  AdminUserListPage,
  AdminUserRow,
  AdminUserSummary,
  AdminUserVideoArtifact,
} from "@/domain/admin/admin.queries";
import { ListAdminUsersUseCase } from "./list-admin-users.usecase";

describe("ListAdminUsersUseCase", () => {
  it("returns_first_page_with_default_sort_by_created_at_desc", async () => {
    const queries = new RecordingAdminQueries();
    const useCase = new ListAdminUsersUseCase(queries);

    const output = await useCase.execute({
      actorId: "admin-1",
      actorIsAdmin: true,
      page: 1,
      pageSize: 50,
    });

    expect(queries.lastInput).toMatchObject({
      sortBy: "createdAt",
      sortDir: "desc",
      page: 1,
      pageSize: 50,
      search: "",
    });
    expect(output.page).toBe(1);
    expect(output.perPage).toBe(50);
  });

  it("clamps_perPage_within_bounds", async () => {
    const queries = new RecordingAdminQueries();
    const useCase = new ListAdminUsersUseCase(queries);

    await useCase.execute({ actorId: "a", actorIsAdmin: true, page: 1, pageSize: 5_000 });
    expect(queries.lastInput.pageSize).toBe(200);

    await useCase.execute({ actorId: "a", actorIsAdmin: true, page: 1, pageSize: 0 });
    expect(queries.lastInput.pageSize).toBe(50);
  });

  it("falls_back_to_defaults_for_unknown_sort_values", async () => {
    const queries = new RecordingAdminQueries();
    const useCase = new ListAdminUsersUseCase(queries);

    await useCase.execute({
      actorId: "a",
      actorIsAdmin: true,
      page: 1,
      pageSize: 50,
      sortBy: "mystery",
      sortDir: "sideways",
    });

    expect(queries.lastInput.sortBy).toBe("createdAt");
    expect(queries.lastInput.sortDir).toBe("desc");
  });

  it("forwards_search_substring_to_queries", async () => {
    const queries = new RecordingAdminQueries();
    const useCase = new ListAdminUsersUseCase(queries);

    await useCase.execute({
      actorId: "a",
      actorIsAdmin: true,
      page: 1,
      pageSize: 50,
      search: "  SEARCHABLE  ",
    });

    expect(queries.lastInput.search).toBe("SEARCHABLE");
  });

  it("returns_correct_pagination_meta_and_serializes_dates", async () => {
    const seededRow: AdminUserRow = {
      id: "u-1",
      name: "User One",
      email: "user1@example.com",
      createdAt: new Date("2026-04-01T00:00:00.000Z"),
      lastLoginAt: new Date("2026-05-01T00:00:00.000Z"),
      videoCount: 3,
      status: "active",
      isAdmin: false,
    };
    const queries = new RecordingAdminQueries({
      items: [seededRow],
      page: 2,
      pageSize: 50,
      total: 99,
    });
    const useCase = new ListAdminUsersUseCase(queries);

    const output = await useCase.execute({
      actorId: "a",
      actorIsAdmin: true,
      page: 2,
      pageSize: 50,
    });

    expect(output).toEqual({
      items: [
        {
          id: "u-1",
          name: "User One",
          email: "user1@example.com",
          createdAt: "2026-04-01T00:00:00.000Z",
          lastLoginAt: "2026-05-01T00:00:00.000Z",
          videoCount: 3,
          status: "active",
          isAdmin: false,
        },
      ],
      page: 2,
      perPage: 50,
      total: 99,
    });
  });

  it("rejects_non_admin_with_admin_access_denied", async () => {
    const useCase = new ListAdminUsersUseCase(new RecordingAdminQueries());
    await expect(
      useCase.execute({ actorId: "u", actorIsAdmin: false, page: 1, pageSize: 50 }),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});

class RecordingAdminQueries implements AdminQueries {
  lastInput: AdminUserListInput = {
    search: "",
    sortBy: "createdAt",
    sortDir: "desc",
    page: 1,
    pageSize: 50,
  };

  constructor(private readonly nextPage: AdminUserListPage = emptyPage()) {}

  getMetrics(): Promise<AdminMetrics> {
    return Promise.resolve({ totalUsers: 0, totalVideos: 0 });
  }

  listUsers(input: AdminUserListInput): Promise<AdminUserListPage> {
    this.lastInput = input;
    return Promise.resolve({ ...this.nextPage, page: input.page, pageSize: input.pageSize });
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

function emptyPage(): AdminUserListPage {
  return { items: [], page: 1, pageSize: 50, total: 0 };
}
