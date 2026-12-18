export interface VideoTagRepository {
  replaceTagsForVideo(videoId: string, tagIds: string[]): Promise<void>;
  findTagIdsForVideo(videoId: string): Promise<string[]>;
  findVideoIdsForTag(tagId: string): Promise<string[]>;
  findVideoIdsForTags(tagIds: string[]): Promise<string[]>;
  findTagsForVideos(videoIds: string[]): Promise<Map<string, { id: string; name: string }[]>>;
}
