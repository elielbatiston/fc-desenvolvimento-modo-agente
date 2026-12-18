import type { Tag } from "@/domain/tag/tag.entity";
import type { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";

export class InMemoryTagRepository implements TagRepository {
  private readonly tags = new Map<string, Tag>();

  constructor(initial: Tag[] = []) {
    for (const tag of initial) this.tags.set(tag.id, tag);
  }

  findById(id: TagId): Promise<Tag | null> {
    return Promise.resolve(this.tags.get(id.value) ?? null);
  }

  findByName(userId: string, name: string): Promise<Tag | null> {
    const found = [...this.tags.values()].find(
      (tag) => tag.userId === userId && tag.name === name,
    );
    return Promise.resolve(found ?? null);
  }

  findByIds(userId: string, ids: string[]): Promise<Tag[]> {
    const idSet = new Set(ids);
    const found = [...this.tags.values()].filter(
      (tag) => tag.userId === userId && idSet.has(tag.id),
    );
    return Promise.resolve(found);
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
