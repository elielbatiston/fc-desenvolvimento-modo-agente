import type { TagListReadModel, TagQueries } from "@/domain/tag/tag.queries";
import type { InMemoryTagRepository } from "@/infra/repository/tag/tag.in-memory-repository";
import type { InMemoryVideoTagRepository } from "@/infra/repository/tag/video-tag.in-memory-repository";

export class InMemoryTagQueries implements TagQueries {
  constructor(
    private readonly tags: InMemoryTagRepository,
    private readonly joins: InMemoryVideoTagRepository,
  ) {}

  listForUserWithUsage(userId: string): Promise<TagListReadModel[]> {
    const owned = this.tags.all().filter((tag) => tag.userId === userId);
    const result: TagListReadModel[] = owned.map((tag) => ({
      id: tag.id,
      name: tag.name,
      usageCount: this.joins.countByTagId(tag.id),
    }));
    return Promise.resolve(result);
  }
}
