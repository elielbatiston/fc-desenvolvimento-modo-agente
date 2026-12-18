import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FolderSidebar } from "./folder-sidebar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

describe("FolderSidebar", () => {
  const noop = () => undefined;

  it("renders_all_videos_then_unfiled_then_user_folders_alphabetically", () => {
    const markup = renderToStaticMarkup(
      <FolderSidebar
        folders={[
          { id: "f-courses", name: "Courses", videoCount: 2 },
          { id: "f-archive", name: "Archive", videoCount: 0 },
          { id: "f-meetings", name: "Meetings", videoCount: 1 },
        ]}
        onFolderAdded={noop}
        onFolderRemoved={noop}
        onFolderUpdated={noop}
        totalVideos={5}
        unfiledVideos={2}
      />,
    );

    const allIndex = markup.indexOf(">All videos");
    const unfiledIndex = markup.indexOf(">Unfiled");
    const archiveIndex = markup.indexOf(">Archive<");
    const coursesIndex = markup.indexOf(">Courses<");
    const meetingsIndex = markup.indexOf(">Meetings<");

    expect(allIndex).toBeGreaterThan(-1);
    expect(unfiledIndex).toBeGreaterThan(allIndex);
    expect(archiveIndex).toBeGreaterThan(unfiledIndex);
    expect(coursesIndex).toBeGreaterThan(archiveIndex);
    expect(meetingsIndex).toBeGreaterThan(coursesIndex);
  });

  it("includes_video_counts_for_each_folder", () => {
    const markup = renderToStaticMarkup(
      <FolderSidebar
        folders={[{ id: "f-courses", name: "Courses", videoCount: 7 }]}
        onFolderAdded={noop}
        onFolderRemoved={noop}
        onFolderUpdated={noop}
        totalVideos={10}
        unfiledVideos={3}
      />,
    );

    expect(markup).toContain(">7<");
    expect(markup).toContain(">10<");
    expect(markup).toContain(">3<");
  });
});
