import { describe, expect, it } from "vitest";
import { Folder } from "@/domain/folder/folder.entity";
import { FolderId } from "@/domain/folder/folder-id.vo";
import { Video } from "@/domain/video/video.entity";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryFolderRepository } from "./folder.in-memory-repository";

describe("InMemoryFolderRepository", () => {
  it("saves_and_finds_by_id", async () => {
    const folder = Folder.create({ userId: "user-1", name: "Courses" });
    const repo = new InMemoryFolderRepository();

    await repo.save(folder);

    const found = await repo.findById(FolderId.from(folder.id));
    expect(found?.name).toBe("Courses");
  });

  it("finds_by_user_and_name_case_insensitive", async () => {
    const folder = Folder.create({ userId: "user-1", name: "Courses" });
    const repo = new InMemoryFolderRepository();
    await repo.save(folder);

    const found = await repo.findByOwnerAndNameLowercase("user-1", "courses");

    expect(found?.id).toBe(folder.id);
  });

  it("delete_unfiles_associated_videos_atomically", async () => {
    const videos = new InMemoryVideoRepository();
    const folder = Folder.create({ userId: "user-1", name: "Meetings" });
    const folders = new InMemoryFolderRepository(videos);
    await folders.save(folder);
    const video = Video.create({
      userId: "user-1",
      originalFilename: "x.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/x.mp4",
    });
    video.assignToFolder(folder.id);
    await videos.save(video);

    const result = await folders.deleteAndUnfileVideos(FolderId.from(folder.id));

    expect(result).toBe(true);
    expect(await folders.findById(FolderId.from(folder.id))).toBeNull();
    const reloaded = videos.all();
    expect(reloaded[0]?.folderId).toBeNull();
  });

  it("returns_false_when_deleting_unknown_folder", async () => {
    const folders = new InMemoryFolderRepository();
    const result = await folders.deleteAndUnfileVideos(
      FolderId.from("770e8400-e29b-41d4-a716-446655440099"),
    );
    expect(result).toBe(false);
  });
});
