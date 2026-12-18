import { LibraryViewMode, type LibraryViewModeValue } from "./library-view-mode.vo";

type CreateUserPreferenceProps = {
  userId: string;
  libraryViewMode?: string;
  createdAt?: Date;
};

type RestoreUserPreferenceProps = Required<CreateUserPreferenceProps> & {
  updatedAt: Date;
};

export class UserPreference {
  private constructor(
    private readonly ownerId: string,
    private viewMode: LibraryViewMode,
    private readonly created: Date,
    private updated: Date,
  ) {}

  static create(props: CreateUserPreferenceProps): UserPreference {
    const now = props.createdAt ?? new Date();
    return new UserPreference(
      props.userId,
      props.libraryViewMode ? LibraryViewMode.create(props.libraryViewMode) : LibraryViewMode.default(),
      now,
      now,
    );
  }

  static restore(props: RestoreUserPreferenceProps): UserPreference {
    return new UserPreference(
      props.userId,
      LibraryViewMode.create(props.libraryViewMode),
      props.createdAt,
      props.updatedAt,
    );
  }

  updateLibraryViewMode(value: string, at: Date = new Date()): void {
    this.viewMode = LibraryViewMode.create(value);
    this.updated = at;
  }

  get userId(): string {
    return this.ownerId;
  }

  get libraryViewMode(): LibraryViewModeValue {
    return this.viewMode.value;
  }

  get createdAt(): Date {
    return this.created;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  toJSON(): never {
    throw new Error("Do not serialize UserPreference directly. Use a preferences output DTO.");
  }
}
