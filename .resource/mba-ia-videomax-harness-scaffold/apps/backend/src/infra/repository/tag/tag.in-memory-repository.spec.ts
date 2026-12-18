import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import { TagId } from "@/domain/tag/tag-id.vo";
import { InMemoryTagRepository } from "./tag.in-memory-repository";

describe("InMemoryTagRepository", () => {
  it("find_by_name_returns_match_for_user", async () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    const repo = new InMemoryTagRepository([tag]);

    const found = await repo.findByName("user-1", "lecture");

    expect(found?.id).toBe(tag.id);
  });

  it("find_by_name_does_not_match_other_user_tag", async () => {
    const tag = Tag.create({ userId: "other", name: "lecture" });
    const repo = new InMemoryTagRepository([tag]);

    const found = await repo.findByName("user-1", "lecture");

    expect(found).toBeNull();
  });

  it("delete_removes_tag", async () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    const repo = new InMemoryTagRepository([tag]);

    const deleted = await repo.delete(TagId.from(tag.id));

    expect(deleted).toBe(true);
    expect(await repo.findById(TagId.from(tag.id))).toBeNull();
  });
});
