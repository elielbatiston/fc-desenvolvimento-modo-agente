import type { Tag } from "./tag.entity";
import type { TagId } from "./tag-id.vo";

export interface TagRepository {
  findById(id: TagId): Promise<Tag | null>;
  findByName(userId: string, name: string): Promise<Tag | null>;
  findByIds(userId: string, ids: string[]): Promise<Tag[]>;
  save(tag: Tag): Promise<void>;
  delete(id: TagId): Promise<boolean>;
}
