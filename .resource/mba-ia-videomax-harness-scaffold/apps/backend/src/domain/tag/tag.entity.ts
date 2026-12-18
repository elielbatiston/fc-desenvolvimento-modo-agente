import { TagId } from "./tag-id.vo";
import { TagName } from "./tag-name.vo";

type CreateTagProps = {
  userId: string;
  name: string;
  createdAt?: Date;
};

type RestoreTagProps = {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export class Tag {
  private constructor(
    private readonly tagId: TagId,
    private readonly ownerId: string,
    private tagName: TagName,
    private readonly createdAtDate: Date,
    private updatedAtDate: Date,
  ) {}

  static create(props: CreateTagProps): Tag {
    const now = props.createdAt ?? new Date();
    return new Tag(TagId.generate(), props.userId, TagName.create(props.name), now, now);
  }

  static restore(props: RestoreTagProps): Tag {
    return new Tag(
      TagId.from(props.id),
      props.userId,
      TagName.create(props.name),
      props.createdAt,
      props.updatedAt,
    );
  }

  rename(newName: string, at: Date = new Date()): void {
    this.tagName = TagName.create(newName);
    this.updatedAtDate = at;
  }

  get id(): string {
    return this.tagId.value;
  }

  get userId(): string {
    return this.ownerId;
  }

  get name(): string {
    return this.tagName.value;
  }

  get createdAt(): Date {
    return this.createdAtDate;
  }

  get updatedAt(): Date {
    return this.updatedAtDate;
  }

  toJSON(): never {
    throw new Error("Do not serialize Tag directly. Use a tag output DTO.");
  }
}
