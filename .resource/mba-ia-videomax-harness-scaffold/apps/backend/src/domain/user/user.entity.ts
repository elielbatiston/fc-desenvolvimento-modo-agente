import { Email } from "./email.vo";
import { AlreadyActiveUserError, AlreadySuspendedUserError } from "./errors";
import { FullName } from "./full-name.vo";
import { HashedPassword } from "./hashed-password.vo";
import { UserId } from "./user-id.vo";

export type UserStatus = "active" | "suspended";

type CreateUserProps = {
  name: string;
  email: string;
  passwordHash: string;
};

type RestoreUserProps = CreateUserProps & {
  id: string;
  isAdmin: boolean;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
};

export class User {
  private constructor(
    private readonly userId: UserId,
    private userName: FullName,
    private userEmail: Email,
    private userPasswordHash: HashedPassword,
    private readonly admin: boolean,
    private userStatus: UserStatus,
    private readonly created: Date,
    private updated: Date,
    private lastLogin: Date | null,
  ) {}

  static create(props: CreateUserProps): User {
    const now = new Date();
    return new User(
      UserId.generate(),
      FullName.create(props.name),
      Email.create(props.email),
      HashedPassword.restore(props.passwordHash),
      false,
      "active",
      now,
      now,
      null,
    );
  }

  static restore(props: RestoreUserProps): User {
    return new User(
      UserId.from(props.id),
      FullName.fromTrusted(props.name),
      Email.fromTrusted(props.email),
      HashedPassword.restore(props.passwordHash),
      props.isAdmin,
      props.status,
      props.createdAt,
      props.updatedAt,
      props.lastLoginAt,
    );
  }

  recordSuccessfulLogin(at: Date): void {
    this.lastLogin = at;
    this.updated = at;
  }

  suspend(at: Date = new Date()): void {
    if (this.userStatus === "suspended") throw new AlreadySuspendedUserError(this.id);
    this.userStatus = "suspended";
    this.updated = at;
  }

  reactivate(at: Date = new Date()): void {
    if (this.userStatus === "active") throw new AlreadyActiveUserError(this.id);
    this.userStatus = "active";
    this.updated = at;
  }

  get id(): string {
    return this.userId.value;
  }

  get name(): string {
    return this.userName.value;
  }

  get email(): string {
    return this.userEmail.value;
  }

  get passwordHash(): string {
    return this.userPasswordHash.value;
  }

  get isAdmin(): boolean {
    return this.admin;
  }

  get status(): UserStatus {
    return this.userStatus;
  }

  get createdAt(): Date {
    return this.created;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  get lastLoginAt(): Date | null {
    return this.lastLogin;
  }

  toJSON(): never {
    throw new Error("Do not serialize User directly. Use an auth output DTO.");
  }
}
