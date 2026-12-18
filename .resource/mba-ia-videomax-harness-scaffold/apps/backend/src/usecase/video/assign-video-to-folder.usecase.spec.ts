import { describe, expect, it } from "vitest";
import { Folder } from "@/domain/folder/folder.entity";
import type { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { AssignVideoToFolderUseCase } from "./assign-video-to-folder.usecase";

describe("AssignVideoToFolderUseCase", () => {
  it("assigns_video_to_owned_folder", async () => {
    const ctx = setup();

    const output = await ctx.useCase.execute({
      actorId: "user-1",
      videoId: ctx.video.id,
      folderId: ctx.folder.id,
    });

    expect(output.video.folderId).toBe(ctx.folder.id);
    expect(ctx.videos.mustFind(ctx.video.id).folderId).toBe(ctx.folder.id);
  });

  it("unfiles_video_when_folder_id_is_null", async () => {
    const ctx = setup();
    ctx.video.assignToFolder(ctx.folder.id);
    await ctx.videos.save(ctx.video);

    const output = await ctx.useCase.execute({
      actorId: "user-1",
      videoId: ctx.video.id,
      folderId: null,
    });

    expect(output.video.folderId).toBeNull();
    expect(ctx.videos.mustFind(ctx.video.id).folderId).toBeNull();
  });

  it("returns_video_not_found_when_actor_does_not_own_video", async () => {
    const ctx = setup();

    await expect(
      ctx.useCase.execute({ actorId: "user-2", videoId: ctx.video.id, folderId: ctx.folder.id }),
    ).rejects.toMatchObject({ code: "video_not_found" });
  });

  it("returns_folder_not_found_when_actor_does_not_own_folder", async () => {
    const folders = new FakeFolderRepository();
    const otherFolder = Folder.create({ userId: "user-2", name: "Foreign" });
    void folders.save(otherFolder);
    const videos = new FakeVideoRepository();
    const video = Video.create({
      userId: "user-1",
      originalFilename: "x.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/x.mp4",
    });
    void videos.save(video);
    const useCase = new AssignVideoToFolderUseCase(videos, folders);

    await expect(
      useCase.execute({ actorId: "user-1", videoId: video.id, folderId: otherFolder.id }),
    ).rejects.toMatchObject({ code: "folder_not_found" });
  });
});

function setup() {
  const folders = new FakeFolderRepository();
  const videos = new FakeVideoRepository();
  const folder = Folder.create({ userId: "user-1", name: "Courses" });
  const video = Video.create({
    userId: "user-1",
    originalFilename: "x.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/x.mp4",
  });
  void folders.save(folder);
  void videos.save(video);
  const useCase = new AssignVideoToFolderUseCase(videos, folders);
  return { folders, videos, folder, video, useCase };
}

class FakeFolderRepository implements FolderRepository {
  private readonly map = new Map<string, Folder>();

  findById(id: FolderId): Promise<Folder | null> {
    return Promise.resolve(this.map.get(id.value) ?? null);
  }

  findByOwnerAndNameLowercase(userId: string, nameLowercase: string): Promise<Folder | null> {
    const match = [...this.map.values()].find(
      (folder) => folder.userId === userId && folder.nameLowercase === nameLowercase,
    );
    return Promise.resolve(match ?? null);
  }

  save(folder: Folder): Promise<void> {
    this.map.set(folder.id, folder);
    return Promise.resolve();
  }

  deleteAndUnfileVideos(id: FolderId): Promise<boolean> {
    return Promise.resolve(this.map.delete(id.value));
  }
}

class FakeVideoRepository implements VideoRepository {
  private readonly map = new Map<string, Video>();

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.map.get(id.value) ?? null);
  }

  findByOwner(userId: string): Promise<Video[]> {
    return Promise.resolve([...this.map.values()].filter((video) => video.userId === userId));
  }

  save(video: Video): Promise<void> {
    this.map.set(video.id, video);
    return Promise.resolve();
  }

  delete(id: VideoId): Promise<boolean> {
    return Promise.resolve(this.map.delete(id.value));
  }

  claimNextProcessable(_input: ClaimNextInput): Promise<Video | null> {
    return Promise.resolve(null);
  }

  findByLease(_workerId: string): Promise<Video[]> {
    return Promise.resolve([]);
  }

  findDueForRetry(_now: Date): Promise<Video[]> {
    return Promise.resolve([]);
  }

  releaseLease(_id: VideoId): Promise<void> {
    return Promise.resolve();
  }

  mustFind(id: string): Video {
    const video = this.map.get(id);
    if (!video) throw new Error(`Missing test video ${id}`);
    return video;
  }
}
