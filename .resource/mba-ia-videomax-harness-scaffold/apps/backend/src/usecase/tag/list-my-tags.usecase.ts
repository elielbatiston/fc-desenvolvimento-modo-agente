import type { TagQueries } from "@/domain/tag/tag.queries";
import type { ListMyTagsInput, ListMyTagsOutput } from "./list-my-tags.dto";

export class ListMyTagsUseCase {
  constructor(private readonly tags: TagQueries) {}

  async execute(input: ListMyTagsInput): Promise<ListMyTagsOutput> {
    const rows = await this.tags.listForUserWithUsage(input.actorId);
    const sorted = [...rows].sort((left, right) => left.name.localeCompare(right.name));
    return { tags: sorted };
  }
}
