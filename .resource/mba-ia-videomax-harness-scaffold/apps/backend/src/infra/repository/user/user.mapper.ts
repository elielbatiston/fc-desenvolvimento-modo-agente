import { User, type UserStatus } from "@/domain/user/user.entity";

export type UserPersistenceRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isAdmin: boolean;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
};

export function toUserEntity(row: UserPersistenceRecord): User {
  return User.restore({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    isAdmin: row.isAdmin,
    status: toUserStatus(row.status),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    lastLoginAt: row.lastLoginAt,
  });
}

export function toUserPersistence(user: User): UserPersistenceRecord {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    isAdmin: user.isAdmin,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function toUserStatus(value: string): UserStatus {
  if (value === "active" || value === "suspended") return value;
  throw new Error(`Invalid user status "${value}". Expected active or suspended.`);
}
