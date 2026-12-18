import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import { InMemoryTagRepository } from "./tag.in-memory-repository";
import { InMemoryVideoTagRepository } from "./video-tag.in-memory-repository";

describe("InMemoryVideoTagRepository", () => {
  it("replace_tags_for_video_writes_full_set", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tagB = Tag.create({ userId: "user-1", name: "rnn" });
    const tags = new InMemoryTagRepository([tagA, tagB]);
    const repo = new InMemoryVideoTagRepository(tags);

    await repo.replaceTagsForVideo("v1", [tagA.id, tagB.id]);

    const ids = await repo.findTagIdsForVideo("v1");
    expect(ids.sort()).toEqual([tagA.id, tagB.id].sort());
  });

  it("replace_tags_for_video_with_empty_set_clears_all", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tags = new InMemoryTagRepository([tagA]);
    const repo = new InMemoryVideoTagRepository(tags);
    await repo.replaceTagsForVideo("v1", [tagA.id]);

    await repo.replaceTagsForVideo("v1", []);

    expect(await repo.findTagIdsForVideo("v1")).toEqual([]);
  });
});
