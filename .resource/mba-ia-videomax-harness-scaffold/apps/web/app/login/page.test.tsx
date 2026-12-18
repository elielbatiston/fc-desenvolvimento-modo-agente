import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";
import { getCurrentSession } from "@/lib/session";
import { redirect } from "next/navigation";

vi.mock("@/lib/session", () => ({
  getCurrentSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const mockedGetCurrentSession = vi.mocked(getCurrentSession);
const mockedRedirect = vi.mocked(redirect);

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders_login_form_with_create_account_link", async () => {
    mockedGetCurrentSession.mockResolvedValue({ authenticated: false });

    const markup = renderToStaticMarkup(await LoginPage());

    expect(markup).toContain("Welcome back");
    expect(markup).toContain('name="email"');
    expect(markup).toContain('name="password"');
    expect(markup).toContain("Sign in");
    expect(markup).toContain('href="/register"');
  });

  it("redirects_authenticated_user_to_app", async () => {
    mockedGetCurrentSession.mockResolvedValue({
      authenticated: true,
      user: { id: "user-1", name: "Test", email: "test@example.com", isAdmin: false },
    });

    await expect(LoginPage()).rejects.toThrow("NEXT_REDIRECT:/app");

    expect(mockedRedirect).toHaveBeenCalledWith("/app");
  });
});
