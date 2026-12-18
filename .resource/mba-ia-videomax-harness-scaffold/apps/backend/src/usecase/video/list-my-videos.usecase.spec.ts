import { describe, expect, it } from "vitest";
import type {
  VideoListFilters,
  VideoListReadModel,
  VideoListSort,
  VideoQueries,
} from "@/domain/video/video.queries";
import { ListMyVideosUseCase } from "./list-my-videos.usecase";

describe("ListMyVideosUseCase", () => {
  it("returns_only_actor_owned_videos", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Mine", "2026-05-02T12:00:00.000Z"),
      makeVideo("user-2", "Other", "2026-05-02T13:00:00.000Z"),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.videos).toHaveLength(1);
    expect(output.videos[0]?.title).toBe("Mine");
  });

  it("sorts_by_uploaded_at_descending", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Old", "2026-05-02T12:00:00.000Z"),
      makeVideo("user-1", "New", "2026-05-02T13:00:00.000Z"),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50 });

    expect(output.videos.map((video) => video.title)).toEqual(["New", "Old"]);
  });

  it("returns_videos_sorted_by_oldest_when_requested", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Old", "2026-05-02T12:00:00.000Z"),
      makeVideo("user-1", "New", "2026-05-02T13:00:00.000Z"),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50, sort: "oldest" });

    expect(output.videos.map((video) => video.title)).toEqual(["Old", "New"]);
  });

  it("returns_videos_sorted_by_title_ascending_when_requested", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Zulu", "2026-05-02T12:00:00.000Z"),
      makeVideo("user-1", "Alpha", "2026-05-02T13:00:00.000Z"),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50, sort: "title-asc" });

    expect(output.videos.map((video) => video.title)).toEqual(["Alpha", "Zulu"]);
  });

  it("falls_back_to_recent_for_unknown_sort", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Old", "2026-05-02T12:00:00.000Z"),
      makeVideo("user-1", "New", "2026-05-02T13:00:00.000Z"),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50, sort: "sideways" });

    expect(output.videos.map((video) => video.title)).toEqual(["New", "Old"]);
  });

  it("forwards_tag_ids_filter_to_queries", async () => {
    const queries = new FakeVideoQueries([]);
    const useCase = new ListMyVideosUseCase(queries);

    await useCase.execute({ actorId: "user-1", page: 1, pageSize: 50, tagIds: ["tag-A"] });

    expect(queries.lastFilters?.tagIds).toEqual(["tag-A"]);
  });

  it("filters_by_folder_id", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "InCourses", "2026-05-02T12:00:00.000Z", "folder-courses"),
      makeVideo("user-1", "Unfiled", "2026-05-02T13:00:00.000Z", null),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({
      actorId: "user-1",
      page: 1,
      pageSize: 50,
      folderFilter: { kind: "folder", folderId: "folder-courses" },
    });

    expect(output.videos.map((video) => video.title)).toEqual(["InCourses"]);
  });

  it("filters_by_unfiled", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "InCourses", "2026-05-02T12:00:00.000Z", "folder-courses"),
      makeVideo("user-1", "Unfiled", "2026-05-02T13:00:00.000Z", null),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({
      actorId: "user-1",
      page: 1,
      pageSize: 50,
      folderFilter: { kind: "unfiled" },
    });

    expect(output.videos.map((video) => video.title)).toEqual(["Unfiled"]);
  });

  it("applies_folder_filter_with_existing_sort", async () => {
    const queries = new FakeVideoQueries([
      makeVideo("user-1", "Beta", "2026-05-02T12:00:00.000Z", "folder-courses"),
      makeVideo("user-1", "Alpha", "2026-05-02T13:00:00.000Z", "folder-courses"),
      makeVideo("user-1", "Unfiled", "2026-05-02T14:00:00.000Z", null),
    ]);
    const useCase = new ListMyVideosUseCase(queries);

    const output = await useCase.execute({
      actorId: "user-1",
      page: 1,
      pageSize: 50,
      sort: "title-asc",
      folderFilter: { kind: "folder", folderId: "folder-courses" },
    });

    expect(output.videos.map((video) => video.title)).toEqual(["Alpha", "Beta"]);
  });
});

function makeVideo(
  userId: string,
  title: string,
  uploadedAt: string,
  folderId: string | null = null,
): VideoListReadModel & { userId: string } {
  return {
    id: `${userId}-${title}`,
    userId,
    title,
    description: "",
    originalFilename: `${title}.mp4`,
    fileSizeBytes: 1024,
    durationSeconds: 12,
    containerFormat: "mp4",
    status: "validating",
    failureReason: null,
    thumbnailUrl: null,
    thumbnailState: "placeholder",
    uploadedAt,
    tags: [],
    folderId,
  };
}

class FakeVideoQueries implements VideoQueries {
  lastFilters: VideoListFilters | undefined;

  constructor(private readonly videos: Array<VideoListReadModel & { userId: string }>) {}

  listByOwner(
    userId: string,
    sort: VideoListSort,
    filters?: VideoListFilters,
  ): Promise<VideoListReadModel[]> {
    this.lastFilters = filters;
    const owned = this.videos
      .filter((video) => video.userId === userId)
      .filter((video) => matchesFolder(video, filters))
      .sort(toSort(sort));
    return Promise.resolve(owned.map(({ userId: _userId, ...video }) => video));
  }
}

function matchesFolder(
  video: VideoListReadModel,
  filters: VideoListFilters | undefined,
): boolean {
  const filter = filters?.folderFilter ?? { kind: "any" as const };
  if (filter.kind === "any") return true;
  if (filter.kind === "unfiled") return video.folderId === null;
  return video.folderId === filter.folderId;
}

function toSort(sort: VideoListSort): (left: VideoListReadModel, right: VideoListReadModel) => number {
  if (sort === "oldest") return (left, right) => left.uploadedAt.localeCompare(right.uploadedAt);
  if (sort === "title-asc") return (left, right) => left.title.localeCompare(right.title);
  return (left, right) => right.uploadedAt.localeCompare(left.uploadedAt);
}
