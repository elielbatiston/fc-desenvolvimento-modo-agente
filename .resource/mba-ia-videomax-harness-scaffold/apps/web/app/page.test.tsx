import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./page";
import { getCurrentSession } from "@/lib/session";
import { redirect } from "next/navigation";

vi.mock("@/lib/session", () => ({
  getCurrentSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
}));

const mockedGetCurrentSession = vi.mocked(getCurrentSession);
const mockedRedirect = vi.mocked(redirect);

describe("Home page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders_public_landing_for_anonymous_visitor", async () => {
    mockedGetCurrentSession.mockResolvedValue({ authenticated: false });

    const markup = renderToStaticMarkup(await Home());

    expect(markup).toContain("videomax");
    expect(markup).toContain("Videomax turns long videos into searchable notes.");
    expect(markup).toContain("Create account");
    expect(markup).toContain("Log in");
    expect(markup).toContain("Step 01");
    expect(markup).toContain("Privacy");
    expect(mockedRedirect).not.toHaveBeenCalled();
  });

  it("redirects_authenticated_visitor_to_app", async () => {
    mockedGetCurrentSession.mockResolvedValue({
      authenticated: true,
      user: {
        id: "user-1",
        name: "Test User",
        email: "test@example.com",
        isAdmin: false,
      },
    });

    await expect(Home()).rejects.toThrow("NEXT_REDIRECT:/app");

    expect(mockedRedirect).toHaveBeenCalledWith("/app");
  });
});
