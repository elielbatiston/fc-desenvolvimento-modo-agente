import { TagNotFoundError } from "@/domain/tag/errors";
import { TagId } from "@/domain/tag/tag-id.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import type { DeleteTagInput } from "./delete-tag.dto";

export class DeleteTagUseCase {
  constructor(private readonly tags: TagRepository) {}

  async execute(input: DeleteTagInput): Promise<void> {
    const id = TagId.from(input.tagId);
    const tag = await this.tags.findById(id);
    if (!tag || tag.userId !== input.actorId) throw new TagNotFoundError(input.tagId);

    const deleted = await this.tags.delete(id);
    if (!deleted) throw new TagNotFoundError(input.tagId);
  }
}
