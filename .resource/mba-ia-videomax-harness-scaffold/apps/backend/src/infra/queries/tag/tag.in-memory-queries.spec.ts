import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import { InMemoryTagRepository } from "@/infra/repository/tag/tag.in-memory-repository";
import { InMemoryVideoTagRepository } from "@/infra/repository/tag/video-tag.in-memory-repository";
import { InMemoryTagQueries } from "./tag.in-memory-queries";

describe("InMemoryTagQueries", () => {
  it("list_for_user_with_usage_returns_distinct_video_count_per_tag", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tagB = Tag.create({ userId: "user-1", name: "rnn" });
    const tags = new InMemoryTagRepository([tagA, tagB]);
    const joins = new InMemoryVideoTagRepository(tags);
    await joins.replaceTagsForVideo("v1", [tagA.id]);
    await joins.replaceTagsForVideo("v2", [tagA.id, tagB.id]);
    const queries = new InMemoryTagQueries(tags, joins);

    const rows = await queries.listForUserWithUsage("user-1");

    expect(rows.find((row) => row.id === tagA.id)?.usageCount).toBe(2);
    expect(rows.find((row) => row.id === tagB.id)?.usageCount).toBe(1);
  });

  it("list_for_user_excludes_other_users_tags", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tagB = Tag.create({ userId: "user-2", name: "private" });
    const tags = new InMemoryTagRepository([tagA, tagB]);
    const joins = new InMemoryVideoTagRepository(tags);
    const queries = new InMemoryTagQueries(tags, joins);

    const rows = await queries.listForUserWithUsage("user-1");

    expect(rows.map((row) => row.id)).toEqual([tagA.id]);
  });
});
