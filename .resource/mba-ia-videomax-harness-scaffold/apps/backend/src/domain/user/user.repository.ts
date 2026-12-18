import type { Email } from "./email.vo";
import type { User } from "./user.entity";
import type { UserId } from "./user-id.vo";

export interface UserRepository {
  findById(id: UserId): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
  delete(id: UserId): Promise<void>;
}
