import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import type { VideoTagRepository } from "@/domain/tag/video-tag.repository";
import { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";
import { SetVideoTagsUseCase } from "./set-video-tags.usecase";

const videoId = "660e8400-e29b-41d4-a716-446655440010";
const otherVideoId = "660e8400-e29b-41d4-a716-446655440011";

describe("SetVideoTagsUseCase", () => {
  it("replaces_video_tag_set_with_existing_tag_ids", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tagB = Tag.create({ userId: "user-1", name: "rnn" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository([tagA, tagB]);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    const output = await useCase.execute({
      actorId: "user-1",
      videoId,
      tagIds: [tagA.id, tagB.id],
      newTagNames: [],
    });

    expect(output.tags.map((tag) => tag.name).sort()).toEqual(["lecture", "rnn"]);
    expect(await joins.findTagIdsForVideo(videoId)).toHaveLength(2);
  });

  it("inline_creates_new_tag_names_and_attaches", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository([tagA]);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    const output = await useCase.execute({
      actorId: "user-1",
      videoId,
      tagIds: [tagA.id],
      newTagNames: ["fresh"],
    });

    expect(output.tags.map((tag) => tag.name).sort()).toEqual(["fresh", "lecture"]);
    expect(tags.all().map((tag) => tag.name).sort()).toEqual(["fresh", "lecture"]);
  });

  it("dedupes_resolved_tag_set", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository([tagA]);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    const output = await useCase.execute({
      actorId: "user-1",
      videoId,
      tagIds: [tagA.id, tagA.id],
      newTagNames: ["lecture"],
    });

    expect(output.tags).toHaveLength(1);
  });

  it("rejects_video_owned_by_another_user", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "other-user" })]);
    const tags = new FakeTagRepository([tagA]);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    await expect(
      useCase.execute({ actorId: "user-1", videoId, tagIds: [tagA.id], newTagNames: [] }),
    ).rejects.toMatchObject({ code: "video_not_found" });
  });

  it("rejects_tag_id_owned_by_another_user", async () => {
    const otherTag = Tag.create({ userId: "other-user", name: "private" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository([otherTag]);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    await expect(
      useCase.execute({ actorId: "user-1", videoId, tagIds: [otherTag.id], newTagNames: [] }),
    ).rejects.toMatchObject({ code: "tag_not_found" });
  });

  it("rejects_resolved_set_above_twenty_with_offending_count", async () => {
    const seedTags = Array.from({ length: 21 }, (_, index) =>
      Tag.create({ userId: "user-1", name: `tag-${index + 1}` }),
    );
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository(seedTags);
    const joins = new FakeVideoTagRepository();
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    await expect(
      useCase.execute({
        actorId: "user-1",
        videoId,
        tagIds: seedTags.map((tag) => tag.id),
        newTagNames: [],
      }),
    ).rejects.toMatchObject({
      code: "too_many_video_tags",
      message: expect.stringContaining("21"),
    });
  });

  it("accepts_empty_set_to_clear_all_tags", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const videos = new FakeVideoRepository([makeVideo({ id: videoId, userId: "user-1" })]);
    const tags = new FakeTagRepository([tagA]);
    const joins = new FakeVideoTagRepository();
    await joins.replaceTagsForVideo(videoId, [tagA.id]);
    const useCase = new SetVideoTagsUseCase(videos, tags, joins);

    const output = await useCase.execute({
      actorId: "user-1",
      videoId,
      tagIds: [],
      newTagNames: [],
    });

    expect(output.tags).toEqual([]);
    expect(await joins.findTagIdsForVideo(videoId)).toEqual([]);
  });

  it("returns_404_for_unknown_video_id", async () => {
    const useCase = new SetVideoTagsUseCase(
      new FakeVideoRepository([]),
      new FakeTagRepository(),
      new FakeVideoTagRepository(),
    );

    await expect(
      useCase.execute({ actorId: "user-1", videoId: otherVideoId, tagIds: [], newTagNames: [] }),
    ).rejects.toMatchObject({ code: "video_not_found" });
  });
});

function makeVideo(input: { id: string; userId: string }): Video {
  return Video.restore({
    id: input.id,
    userId: input.userId,
    originalFilename: "Video.mp4",
    title: "Video",
    description: "",
    fileSizeBytes: 1024,
    durationSeconds: 60,
    containerFormat: "mp4",
    storagePath: "/storage/video.mp4",
    thumbnailPath: null,
    thumbnailState: "placeholder",
    status: "ready",
    failureReason: null,
    uploadedAt: new Date("2026-05-02T12:00:00.000Z"),
    updatedAt: new Date("2026-05-02T12:00:00.000Z"),
  });
}

class FakeTagRepository implements TagRepository {
  private readonly tags = new Map<string, Tag>();

  constructor(initial: Tag[] = []) {
    for (const tag of initial) this.tags.set(tag.id, tag);
  }

  findById(id: TagId): Promise<Tag | null> {
    return Promise.resolve(this.tags.get(id.value) ?? null);
  }

  findByName(userId: string, name: string): Promise<Tag | null> {
    return Promise.resolve(
      [...this.tags.values()].find((tag) => tag.userId === userId && tag.name === name) ?? null,
    );
  }

  findByIds(userId: string, ids: string[]): Promise<Tag[]> {
    return Promise.resolve(
      [...this.tags.values()].filter((tag) => tag.userId === userId && ids.includes(tag.id)),
    );
  }

  save(tag: Tag): Promise<void> {
    this.tags.set(tag.id, tag);
    return Promise.resolve();
  }

  delete(id: TagId): Promise<boolean> {
    return Promise.resolve(this.tags.delete(id.value));
  }

  all(): Tag[] {
    return [...this.tags.values()];
  }
}

class FakeVideoTagRepository implements VideoTagRepository {
  private readonly entries: Array<{ videoId: string; tagId: string }> = [];

  replaceTagsForVideo(videoId: string, tagIds: string[]): Promise<void> {
    for (let index = this.entries.length - 1; index >= 0; index -= 1) {
      const entry = this.entries[index];
      if (entry && entry.videoId === videoId) this.entries.splice(index, 1);
    }
    for (const tagId of [...new Set(tagIds)]) this.entries.push({ videoId, tagId });
    return Promise.resolve();
  }

  findTagIdsForVideo(videoId: string): Promise<string[]> {
    return Promise.resolve(
      this.entries.filter((entry) => entry.videoId === videoId).map((entry) => entry.tagId),
    );
  }

  findVideoIdsForTag(tagId: string): Promise<string[]> {
    return Promise.resolve([
      ...new Set(
        this.entries.filter((entry) => entry.tagId === tagId).map((entry) => entry.videoId),
      ),
    ]);
  }

  findVideoIdsForTags(tagIds: string[]): Promise<string[]> {
    const allowed = new Set(tagIds);
    return Promise.resolve([
      ...new Set(
        this.entries.filter((entry) => allowed.has(entry.tagId)).map((entry) => entry.videoId),
      ),
    ]);
  }

  findTagsForVideos(): Promise<Map<string, { id: string; name: string }[]>> {
    return Promise.resolve(new Map<string, { id: string; name: string }[]>());
  }
}

class FakeVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(initial: Video[]) {
    for (const video of initial) this.videos.set(video.id, video);
  }

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(userId: string): Promise<Video[]> {
    return Promise.resolve([...this.videos.values()].filter((video) => video.userId === userId));
  }

  save(video: Video): Promise<void> {
    this.videos.set(video.id, video);
    return Promise.resolve();
  }

  delete(id: VideoId): Promise<boolean> {
    return Promise.resolve(this.videos.delete(id.value));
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
}
