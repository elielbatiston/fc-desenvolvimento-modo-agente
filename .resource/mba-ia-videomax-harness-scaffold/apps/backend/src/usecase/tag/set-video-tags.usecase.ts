import { TagNotFoundError, TooManyVideoTagsError } from "@/domain/tag/errors";
import { Tag } from "@/domain/tag/tag.entity";
import { TagName } from "@/domain/tag/tag-name.vo";
import type { TagRepository } from "@/domain/tag/tag.repository";
import type { VideoTagRepository } from "@/domain/tag/video-tag.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type { SetVideoTagsInput, SetVideoTagsOutput } from "./set-video-tags.dto";

const MAX_TAGS_PER_VIDEO = 20;

export class SetVideoTagsUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly tags: TagRepository,
    private readonly videoTags: VideoTagRepository,
  ) {}

  async execute(input: SetVideoTagsInput): Promise<SetVideoTagsOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }

    const existingTags = await this.resolveExistingTags(input.actorId, input.tagIds);
    const createdTags = await this.resolveNewTags(input.actorId, input.newTagNames);

    const merged = mergeUnique([...existingTags, ...createdTags]);
    if (merged.length > MAX_TAGS_PER_VIDEO) {
      throw new TooManyVideoTagsError(merged.length);
    }

    await this.videoTags.replaceTagsForVideo(input.videoId, merged.map((tag) => tag.id));
    return { tags: merged.map((tag) => ({ id: tag.id, name: tag.name })) };
  }

  private async resolveExistingTags(
    actorId: string,
    tagIds: string[],
  ): Promise<Array<{ id: string; name: string }>> {
    const uniqueIds = [...new Set(tagIds)];
    if (uniqueIds.length === 0) return [];
    const found = await this.tags.findByIds(actorId, uniqueIds);
    const foundById = new Map(found.map((tag) => [tag.id, tag]));
    for (const id of uniqueIds) {
      if (!foundById.has(id)) throw new TagNotFoundError(id);
    }
    return uniqueIds.map((id) => {
      const tag = foundById.get(id);
      if (!tag) throw new TagNotFoundError(id);
      return { id: tag.id, name: tag.name };
    });
  }

  private async resolveNewTags(
    actorId: string,
    rawNames: string[],
  ): Promise<Array<{ id: string; name: string }>> {
    const normalized = [...new Set(rawNames.map((name) => TagName.create(name).value))];
    if (normalized.length === 0) return [];
    const resolved: Array<{ id: string; name: string }> = [];
    for (const name of normalized) {
      const existing = await this.tags.findByName(actorId, name);
      if (existing) {
        resolved.push({ id: existing.id, name: existing.name });
        continue;
      }
      const tag = Tag.create({ userId: actorId, name });
      await this.tags.save(tag);
      resolved.push({ id: tag.id, name: tag.name });
    }
    return resolved;
  }
}

function mergeUnique(
  entries: Array<{ id: string; name: string }>,
): Array<{ id: string; name: string }> {
  const seen = new Set<string>();
  const result: Array<{ id: string; name: string }> = [];
  for (const entry of entries) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    result.push(entry);
  }
  return result;
}
