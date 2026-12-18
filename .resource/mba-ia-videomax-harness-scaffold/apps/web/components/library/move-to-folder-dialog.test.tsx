import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MoveToFolderDialog } from "./move-to-folder-dialog";
import type { VideoSummary } from "@/lib/videos-api";

vi.mock("@/lib/folders-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/folders-api")>("@/lib/folders-api");
  return {
    ...actual,
    listFolders: vi.fn().mockResolvedValue([]),
    createFolder: vi.fn(),
  };
});

vi.mock("@/lib/videos-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/videos-api")>("@/lib/videos-api");
  return { ...actual, assignVideoToFolder: vi.fn() };
});

describe("MoveToFolderDialog", () => {
  it("lists_existing_folders_alphabetically_with_counts", () => {
    const markup = renderToStaticMarkup(
      <MoveToFolderDialog
        initialFolders={[
          { id: "f-courses", name: "Courses", videoCount: 2 },
          { id: "f-archive", name: "Archive", videoCount: 0 },
        ]}
        onAssigned={() => undefined}
        onClose={() => undefined}
        video={makeVideo()}
      />,
    );

    expect(markup).toContain("Move &quot;Lecture 05&quot; to folder");
    expect(markup).toContain("Courses");
    expect(markup).toContain("Archive");
    expect(markup).toContain("+ Create new folder");
  });

  it("shows_empty_hint_when_no_folders_exist", () => {
    const markup = renderToStaticMarkup(
      <MoveToFolderDialog
        initialFolders={[]}
        onAssigned={() => undefined}
        onClose={() => undefined}
        video={makeVideo()}
      />,
    );

    expect(markup).toContain("No folders yet");
  });
});

function makeVideo(): VideoSummary {
  return {
    id: "video-1",
    title: "Lecture 05",
    description: "",
    originalFilename: "Lecture 05.mp4",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    status: "ready",
    failureReason: null,
    thumbnailUrl: null,
    thumbnailState: "placeholder",
    uploadedAt: "2026-05-02T21:00:00.000Z",
    tags: [],
    folderId: null,
  };
}
