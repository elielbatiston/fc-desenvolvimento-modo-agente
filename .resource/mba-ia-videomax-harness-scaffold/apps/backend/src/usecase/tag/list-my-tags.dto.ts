import type { PageInput } from "@/domain/_shared/pagination";
import type { TagListReadModel } from "@/domain/tag/tag.queries";

export type ListMyTagsInput = PageInput & {
  actorId: string;
};

export type ListMyTagsOutput = {
  tags: TagListReadModel[];
};
