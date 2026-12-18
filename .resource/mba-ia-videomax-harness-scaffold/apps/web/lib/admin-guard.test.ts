import { afterEach, describe, expect, it, vi } from "vitest";

const sessionMock = vi.fn();
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("@/lib/session", () => ({
  getCurrentSession: (...args: unknown[]) => sessionMock(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

afterEach(() => {
  sessionMock.mockReset();
  notFoundMock.mockClear();
});

describe("requireAdminSession", () => {
  it("admin_session_passes_through", async () => {
    sessionMock.mockResolvedValue({
      authenticated: true,
      user: { id: "u-1", name: "Admin", email: "admin@example.com", isAdmin: true },
    });
    const { requireAdminSession } = await import("./admin-guard");

    await expect(requireAdminSession()).resolves.toEqual({
      id: "u-1",
      name: "Admin",
      email: "admin@example.com",
      isAdmin: true,
    });
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("non_admin_session_calls_not_found", async () => {
    sessionMock.mockResolvedValue({
      authenticated: true,
      user: { id: "u-2", name: "User", email: "user@example.com", isAdmin: false },
    });
    const { requireAdminSession } = await import("./admin-guard");

    await expect(requireAdminSession()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("anonymous_session_calls_not_found", async () => {
    sessionMock.mockResolvedValue({ authenticated: false });
    const { requireAdminSession } = await import("./admin-guard");

    await expect(requireAdminSession()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });
});
