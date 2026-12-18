import { afterEach, describe, expect, it, vi } from "vitest";
import { createFolder, deleteFolder, listFolders, renameFolder } from "./folders-api";

describe("folders-api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("list_folders_returns_array_with_counts", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        folders: [
          { id: "f1", name: "Archive", videoCount: 0 },
          { id: "f2", name: "Courses", videoCount: 3 },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetch);

    const folders = await listFolders();

    expect(folders).toEqual([
      { id: "f1", name: "Archive", videoCount: 0 },
      { id: "f2", name: "Courses", videoCount: 3 },
    ]);
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/folders");
  });

  it("create_folder_sends_post", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({ folder: { id: "f1", name: "Travel", videoCount: 0 } }, 201),
    );
    vi.stubGlobal("fetch", fetch);

    const folder = await createFolder("Travel");

    expect(folder.name).toBe("Travel");
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/folders");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ name: "Travel" }),
    });
  });

  it("rename_folder_sends_patch", async () => {
    const fetch = vi.fn().mockResolvedValue(
      jsonResponse({ folder: { id: "f1", name: "Renamed", videoCount: 0 } }),
    );
    vi.stubGlobal("fetch", fetch);

    const folder = await renameFolder("f1", "Renamed");

    expect(folder.name).toBe("Renamed");
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/folders/f1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ name: "Renamed" }),
    });
  });

  it("delete_folder_sends_delete", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);

    await deleteFolder("f1");

    expect(fetch.mock.calls[0]?.[0]).toBe("/api/folders/f1");
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE" });
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}
