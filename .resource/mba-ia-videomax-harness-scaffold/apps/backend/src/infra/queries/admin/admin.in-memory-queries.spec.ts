import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import { User } from "@/domain/user/user.entity";
import { InMemoryUserRepository } from "@/infra/repository/user/user.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryAdminQueries } from "./admin.in-memory-queries";

describe("InMemoryAdminQueries", () => {
  it("metrics_returns_total_user_and_video_counts", async () => {
    const users = new InMemoryUserRepository([userA, userB]);
    const videos = new InMemoryVideoRepository([videoA(userA.id), videoB(userA.id)]);
    const queries = new InMemoryAdminQueries(users, videos);

    await expect(queries.getMetrics()).resolves.toEqual({ totalUsers: 2, totalVideos: 2 });
  });

  it("list_users_applies_search_sort_pagination", async () => {
    const users = new InMemoryUserRepository([userA, userB, userC]);
    const videos = new InMemoryVideoRepository([videoA(userB.id), videoB(userB.id)]);
    const queries = new InMemoryAdminQueries(users, videos);

    const filtered = await queries.listUsers({
      search: "second",
      sortBy: "createdAt",
      sortDir: "desc",
      page: 1,
      pageSize: 50,
    });
    expect(filtered.items.map((row) => row.email)).toContain("second@example.com");
    expect(filtered.items).toHaveLength(1);

    const sorted = await queries.listUsers({
      search: "",
      sortBy: "videoCount",
      sortDir: "desc",
      page: 1,
      pageSize: 50,
    });
    expect(sorted.items[0]?.email).toBe("second@example.com");
  });

  it("count_active_admins_excluding_target", async () => {
    const admin1 = User.restore({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Admin One",
      email: "admin1@example.com",
      passwordHash: "h",
      isAdmin: true,
      status: "active",
      createdAt: new Date("2026-04-01T00:00:00Z"),
      updatedAt: new Date("2026-04-01T00:00:00Z"),
      lastLoginAt: null,
    });
    const admin2 = User.restore({
      id: "22222222-2222-4222-8222-222222222222",
      name: "Admin Two",
      email: "admin2@example.com",
      passwordHash: "h",
      isAdmin: true,
      status: "active",
      createdAt: new Date("2026-04-02T00:00:00Z"),
      updatedAt: new Date("2026-04-02T00:00:00Z"),
      lastLoginAt: null,
    });
    const queries = new InMemoryAdminQueries(
      new InMemoryUserRepository([admin1, admin2]),
      new InMemoryVideoRepository(),
    );

    await expect(queries.countActiveAdminsExcluding(admin1.id)).resolves.toBe(1);
    await expect(queries.countActiveAdminsExcluding(admin2.id)).resolves.toBe(1);
  });
});

const userA = User.restore({
  id: "33333333-3333-4333-8333-333333333333",
  name: "First User",
  email: "first@example.com",
  passwordHash: "h",
  isAdmin: false,
  status: "active",
  createdAt: new Date("2026-04-10T00:00:00Z"),
  updatedAt: new Date("2026-04-10T00:00:00Z"),
  lastLoginAt: null,
});

const userB = User.restore({
  id: "44444444-4444-4444-8444-444444444444",
  name: "Second User",
  email: "second@example.com",
  passwordHash: "h",
  isAdmin: false,
  status: "active",
  createdAt: new Date("2026-04-11T00:00:00Z"),
  updatedAt: new Date("2026-04-11T00:00:00Z"),
  lastLoginAt: null,
});

const userC = User.restore({
  id: "55555555-5555-4555-8555-555555555555",
  name: "Third User",
  email: "third@example.com",
  passwordHash: "h",
  isAdmin: false,
  status: "suspended",
  createdAt: new Date("2026-04-12T00:00:00Z"),
  updatedAt: new Date("2026-04-12T00:00:00Z"),
  lastLoginAt: null,
});

function videoA(userId: string): Video {
  return Video.restore({
    id: "66666666-6666-4666-8666-666666666666",
    userId,
    originalFilename: "a.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/tmp/a.mp4",
    title: "A",
    description: "",
    durationSeconds: null,
    thumbnailPath: null,
    thumbnailState: "placeholder",
    status: "ready",
    failureReason: null,
    updatedAt: new Date(),
    uploadedAt: new Date(),
  });
}

function videoB(userId: string): Video {
  return Video.restore({
    id: "77777777-7777-4777-8777-777777777777",
    userId,
    originalFilename: "b.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/tmp/b.mp4",
    title: "B",
    description: "",
    durationSeconds: null,
    thumbnailPath: null,
    thumbnailState: "placeholder",
    status: "ready",
    failureReason: null,
    updatedAt: new Date(),
    uploadedAt: new Date(),
  });
}
