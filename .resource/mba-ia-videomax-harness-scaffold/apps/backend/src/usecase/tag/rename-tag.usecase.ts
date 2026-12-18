import { TagAlreadyExistsError, TagNotFoundError } from "@/domain/tag/errors";
import { TagId } from "@/domain/tag/tag-id.vo";
import { TagName } from "@/domain/tag/tag-name.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import type { RenameTagInput, RenameTagOutput } from "./rename-tag.dto";

export class RenameTagUseCase {
  constructor(private readonly tags: TagRepository) {}

  async execute(input: RenameTagInput): Promise<RenameTagOutput> {
    const tag = await this.tags.findById(TagId.from(input.tagId));
    if (!tag || tag.userId !== input.actorId) throw new TagNotFoundError(input.tagId);

    const newName = TagName.create(input.name).value;
    if (newName !== tag.name) {
      const collision = await this.tags.findByName(input.actorId, newName);
      if (collision && collision.id !== tag.id) throw new TagAlreadyExistsError(newName);
    }

    tag.rename(newName);
    await this.tags.save(tag);
    return { tag: { id: tag.id, name: tag.name } };
  }
}
