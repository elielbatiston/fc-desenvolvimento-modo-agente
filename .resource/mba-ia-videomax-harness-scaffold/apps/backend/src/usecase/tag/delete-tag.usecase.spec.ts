import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import { DeleteTagUseCase } from "./delete-tag.usecase";

describe("DeleteTagUseCase", () => {
  it("deletes_actor_owned_tag", async () => {
    const tag = Tag.create({ userId: "user-1", name: "lecture" });
    const repo = new FakeTagRepository([tag]);
    const useCase = new DeleteTagUseCase(repo);

    await useCase.execute({ actorId: "user-1", tagId: tag.id });

    expect(repo.has(tag.id)).toBe(false);
  });

  it("returns_not_found_when_actor_does_not_own_tag", async () => {
    const tag = Tag.create({ userId: "other", name: "lecture" });
    const repo = new FakeTagRepository([tag]);
    const useCase = new DeleteTagUseCase(repo);

    await expect(
      useCase.execute({ actorId: "user-1", tagId: tag.id }),
    ).rejects.toMatchObject({ code: "tag_not_found" });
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

  has(id: string): boolean {
    return this.tags.has(id);
  }
}
