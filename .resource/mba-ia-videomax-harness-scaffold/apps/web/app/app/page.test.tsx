import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppPage from "./page";
import { getCurrentSession } from "@/lib/session";
import { getPreferencesForCookie } from "@/lib/preferences-api";
import { listVideosForCookie } from "@/lib/videos-api";
import { redirect } from "next/navigation";

vi.mock("@/lib/session", () => ({
  getCurrentSession: vi.fn(),
}));
vi.mock("@/lib/videos-api", () => ({
  listVideosForCookie: vi.fn(),
}));
vi.mock("@/lib/preferences-api", () => ({
  getPreferencesForCookie: vi.fn(),
}));
vi.mock("@/lib/folders-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/folders-api")>("@/lib/folders-api");
  return {
    ...actual,
    listFoldersForCookie: vi.fn().mockResolvedValue([]),
    listFolders: vi.fn().mockResolvedValue([]),
    createFolder: vi.fn(),
    renameFolder: vi.fn(),
    deleteFolder: vi.fn(),
  };
});
vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve({ toString: () => "session_token=test" })),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

const mockedGetCurrentSession = vi.mocked(getCurrentSession);
const mockedGetPreferences = vi.mocked(getPreferencesForCookie);
const mockedListVideos = vi.mocked(listVideosForCookie);
const mockedRedirect = vi.mocked(redirect);

describe("AppPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders_authenticated_placeholder_with_logout", async () => {
    mockedGetCurrentSession.mockResolvedValue({
      authenticated: true,
      user: { id: "user-1", name: "Session User", email: "session@example.com", isAdmin: false },
    });
    mockedListVideos.mockResolvedValue([]);
    mockedGetPreferences.mockResolvedValue({ libraryViewMode: "grid" });

    const markup = renderToStaticMarkup(await AppPage({}));

    expect(markup).toContain("All videos");
    expect(markup).toContain("Log out");
    expect(markup).toContain("Drop your video here");
  });

  it("redirects_anonymous_user_to_login", async () => {
    mockedGetCurrentSession.mockResolvedValue({ authenticated: false });

    await expect(AppPage({})).rejects.toThrow("NEXT_REDIRECT:/login");

    expect(mockedRedirect).toHaveBeenCalledWith("/login");
  });
});
