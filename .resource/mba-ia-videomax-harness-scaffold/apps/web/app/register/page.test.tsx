import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RegisterPage from "./page";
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

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders_register_form_with_inline_error_targets", async () => {
    mockedGetCurrentSession.mockResolvedValue({ authenticated: false });

    const markup = renderToStaticMarkup(await RegisterPage());

    expect(markup).toContain("Create your library");
    expect(markup).toContain('name="name"');
    expect(markup).toContain('name="email"');
    expect(markup).toContain('name="password"');
    expect(markup).toContain('name="passwordConfirmation"');
    expect(markup).toContain("Password &gt;= 8 chars");
    expect(markup).toContain('href="/login"');
  });

  it("redirects_authenticated_user_to_app", async () => {
    mockedGetCurrentSession.mockResolvedValue({
      authenticated: true,
      user: { id: "user-1", name: "Test", email: "test@example.com", isAdmin: false },
    });

    await expect(RegisterPage()).rejects.toThrow("NEXT_REDIRECT:/app");

    expect(mockedRedirect).toHaveBeenCalledWith("/app");
  });
});
