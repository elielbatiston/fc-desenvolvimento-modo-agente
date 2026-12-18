import { FolderId } from "./folder-id.vo";
import { FolderName } from "./folder-name.vo";

type CreateFolderProps = {
  userId: string;
  name: string;
  createdAt?: Date;
};

type RestoreFolderProps = {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export class Folder {
  private constructor(
    private readonly identifier: FolderId,
    private readonly ownerId: string,
    private folderName: FolderName,
    private readonly created: Date,
    private updated: Date,
  ) {}

  static create(props: CreateFolderProps): Folder {
    const now = props.createdAt ?? new Date();
    return new Folder(FolderId.generate(), props.userId, FolderName.create(props.name), now, now);
  }

  static restore(props: RestoreFolderProps): Folder {
    return new Folder(
      FolderId.from(props.id),
      props.userId,
      FolderName.create(props.name),
      props.createdAt,
      props.updatedAt,
    );
  }

  rename(name: string, at: Date = new Date()): void {
    this.folderName = FolderName.create(name);
    this.updated = at;
  }

  get id(): string {
    return this.identifier.value;
  }

  get userId(): string {
    return this.ownerId;
  }

  get name(): string {
    return this.folderName.value;
  }

  get nameLowercase(): string {
    return this.folderName.lowercase;
  }

  get createdAt(): Date {
    return this.created;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  toJSON(): never {
    throw new Error("Do not serialize Folder directly. Use a folder output DTO.");
  }
}
