import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import { RenameTagUseCase } from "./rename-tag.usecase";

describe("RenameTagUseCase", () => {
  it("renames_actor_owned_tag", async () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    const repo = new FakeTagRepository([tag]);
    const useCase = new RenameTagUseCase(repo);

    const output = await useCase.execute({ actorId: "user-1", tagId: tag.id, name: "lectures" });

    expect(output.tag.name).toBe("lectures");
  });

  it("returns_not_found_when_actor_does_not_own_tag", async () => {
    const tag = Tag.create({ userId: "other", name: "lecture" });
    const repo = new FakeTagRepository([tag]);
    const useCase = new RenameTagUseCase(repo);

    await expect(
      useCase.execute({ actorId: "user-1", tagId: tag.id, name: "lectures" }),
    ).rejects.toMatchObject({ code: "tag_not_found" });
  });

  it("rejects_collision_with_existing_tag_name", async () => {
    const tagA = Tag.create({ userId: "user-1", name: "lecture" });
    const tagB = Tag.create({ userId: "user-1", name: "draft" });
    const repo = new FakeTagRepository([tagA, tagB]);
    const useCase = new RenameTagUseCase(repo);

    await expect(
      useCase.execute({ actorId: "user-1", tagId: tagB.id, name: "lecture" }),
    ).rejects.toMatchObject({ code: "tag_already_exists" });
  });
});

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
}
