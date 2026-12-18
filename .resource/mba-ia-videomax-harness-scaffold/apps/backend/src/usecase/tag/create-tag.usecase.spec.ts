import { describe, expect, it } from "vitest";
import { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import { CreateTagUseCase } from "./create-tag.usecase";

describe("CreateTagUseCase", () => {
  it("creates_tag_for_actor", async () => {
    const repo = new FakeTagRepository();
    const useCase = new CreateTagUseCase(repo);

    const output = await useCase.execute({ actorId: "user-1", name: "lecture" });

    expect(output.tag.name).toBe("lecture");
    expect(output.tag.usageCount).toBe(0);
    expect(repo.all()).toHaveLength(1);
  });

  it("rejects_invalid_name", async () => {
    const useCase = new CreateTagUseCase(new FakeTagRepository());

    await expect(useCase.execute({ actorId: "user-1", name: "Mixed Case" })).rejects.toMatchObject({
      code: "invalid_tag_name",
    });
  });

  it("rejects_duplicate_name_for_same_user", async () => {
    const repo = new FakeTagRepository([Tag.create({ userId: "user-1", name: "lecture" })]);
    const useCase = new CreateTagUseCase(repo);

    await expect(useCase.execute({ actorId: "user-1", name: "lecture" })).rejects.toMatchObject({
      code: "tag_already_exists",
    });
  });

  it("allows_same_name_for_different_users", async () => {
    const repo = new FakeTagRepository([Tag.create({ userId: "user-1", name: "lecture" })]);
    const useCase = new CreateTagUseCase(repo);

    const output = await useCase.execute({ actorId: "user-2", name: "lecture" });

    expect(output.tag.name).toBe("lecture");
    expect(repo.all()).toHaveLength(2);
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

  all(): Tag[] {
    return [...this.tags.values()];
  }
}
