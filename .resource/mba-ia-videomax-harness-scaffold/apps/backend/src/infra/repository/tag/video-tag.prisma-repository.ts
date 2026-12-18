import type { VideoTagRepository } from "@/domain/tag/video-tag.repository";

type VideoTagRecord = {
  videoId: string;
  tagId: string;
};

type VideoTagWithTag = VideoTagRecord & { tag: { id: string; name: string } };

type PrismaVideoTagDelegate = {
  deleteMany(input: { where: { videoId: string } }): Promise<{ count: number }>;
  createMany(input: { data: VideoTagRecord[] }): Promise<{ count: number }>;
  findMany(
    input:
      | { where: { videoId: string }; select: { tagId: true } }
      | { where: { tagId: string }; select: { videoId: true } }
      | { where: { tagId: { in: string[] } }; select: { videoId: true } }
      | {
          where: { videoId: { in: string[] } };
          select: { videoId: true; tag: { select: { id: true; name: true } } };
        },
  ): Promise<unknown>;
};

export type PrismaVideoTagClient = {
  videoTag: PrismaVideoTagDelegate;
  $transaction: <T>(fn: (tx: PrismaVideoTagClient) => Promise<T>) => Promise<T>;
};

export class PrismaVideoTagRepository implements VideoTagRepository {
  constructor(private readonly prisma: PrismaVideoTagClient) {}

  async replaceTagsForVideo(videoId: string, tagIds: string[]): Promise<void> {
    const unique = [...new Set(tagIds)];
    await this.prisma.$transaction(async (tx) => {
      await tx.videoTag.deleteMany({ where: { videoId } });
      if (unique.length > 0) {
        await tx.videoTag.createMany({
          data: unique.map((tagId) => ({ videoId, tagId })),
        });
      }
    });
  }

  async findTagIdsForVideo(videoId: string): Promise<string[]> {
    const rows = (await this.prisma.videoTag.findMany({
      where: { videoId },
      select: { tagId: true },
    })) as Array<{ tagId: string }>;
    return rows.map((row) => row.tagId);
  }

  async findVideoIdsForTag(tagId: string): Promise<string[]> {
    const rows = (await this.prisma.videoTag.findMany({
      where: { tagId },
      select: { videoId: true },
    })) as Array<{ videoId: string }>;
    return rows.map((row) => row.videoId);
  }

  async findVideoIdsForTags(tagIds: string[]): Promise<string[]> {
    if (tagIds.length === 0) return [];
    const rows = (await this.prisma.videoTag.findMany({
      where: { tagId: { in: tagIds } },
      select: { videoId: true },
    })) as Array<{ videoId: string }>;
    return [...new Set(rows.map((row) => row.videoId))];
  }

  async findTagsForVideos(
    videoIds: string[],
  ): Promise<Map<string, { id: string; name: string }[]>> {
    const result = new Map<string, { id: string; name: string }[]>();
    for (const videoId of videoIds) result.set(videoId, []);
    if (videoIds.length === 0) return result;
    const rows = (await this.prisma.videoTag.findMany({
      where: { videoId: { in: videoIds } },
      select: { videoId: true, tag: { select: { id: true, name: true } } },
    })) as VideoTagWithTag[];
    for (const row of rows) {
      const list = result.get(row.videoId);
      if (!list) continue;
      list.push({ id: row.tag.id, name: row.tag.name });
    }
    return result;
  }
}
