import { TagAlreadyExistsError } from "@/domain/tag/errors";
import { Tag } from "@/domain/tag/tag.entity";
import { TagName } from "@/domain/tag/tag-name.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import type { CreateTagInput, CreateTagOutput } from "./create-tag.dto";

export class CreateTagUseCase {
  constructor(private readonly tags: TagRepository) {}

  async execute(input: CreateTagInput): Promise<CreateTagOutput> {
    const name = TagName.create(input.name).value;
    const existing = await this.tags.findByName(input.actorId, name);
    if (existing) throw new TagAlreadyExistsError(name);

    const tag = Tag.create({ userId: input.actorId, name });
    await this.tags.save(tag);
    return { tag: { id: tag.id, name: tag.name, usageCount: 0 } };
  }
}
