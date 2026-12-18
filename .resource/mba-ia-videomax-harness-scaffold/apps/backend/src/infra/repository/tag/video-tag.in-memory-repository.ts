import type { InMemoryTagRepository } from "@/infra/repository/tag/tag.in-memory-repository";
import type { VideoTagRepository } from "@/domain/tag/video-tag.repository";

type Association = { videoId: string; tagId: string };

export class InMemoryVideoTagRepository implements VideoTagRepository {
  private readonly associations: Association[] = [];

  constructor(
    private readonly tags: InMemoryTagRepository,
    initial: Association[] = [],
  ) {
    for (const association of initial) this.associations.push({ ...association });
  }

  replaceTagsForVideo(videoId: string, tagIds: string[]): Promise<void> {
    for (let index = this.associations.length - 1; index >= 0; index -= 1) {
      const entry = this.associations[index];
      if (entry && entry.videoId === videoId) this.associations.splice(index, 1);
    }
    const unique = [...new Set(tagIds)];
    for (const tagId of unique) this.associations.push({ videoId, tagId });
    return Promise.resolve();
  }

  findTagIdsForVideo(videoId: string): Promise<string[]> {
    const ids = this.associations
      .filter((entry) => entry.videoId === videoId)
      .map((entry) => entry.tagId);
    return Promise.resolve(ids);
  }

  findVideoIdsForTag(tagId: string): Promise<string[]> {
    const ids = this.associations
      .filter((entry) => entry.tagId === tagId)
      .map((entry) => entry.videoId);
    return Promise.resolve([...new Set(ids)]);
  }

  findVideoIdsForTags(tagIds: string[]): Promise<string[]> {
    const allowed = new Set(tagIds);
    const matches = this.associations
      .filter((entry) => allowed.has(entry.tagId))
      .map((entry) => entry.videoId);
    return Promise.resolve([...new Set(matches)]);
  }

  findTagsForVideos(videoIds: string[]): Promise<Map<string, { id: string; name: string }[]>> {
    const result = new Map<string, { id: string; name: string }[]>();
    for (const videoId of videoIds) result.set(videoId, []);
    const allTags = this.tags.all();
    const tagsById = new Map(allTags.map((tag) => [tag.id, tag]));
    for (const association of this.associations) {
      const list = result.get(association.videoId);
      if (!list) continue;
      const tag = tagsById.get(association.tagId);
      if (tag) list.push({ id: tag.id, name: tag.name });
    }
    return Promise.resolve(result);
  }

  countByTagId(tagId: string): number {
    return this.associations.filter((entry) => entry.tagId === tagId).length;
  }

  all(): Association[] {
    return this.associations.map((entry) => ({ ...entry }));
  }
}
