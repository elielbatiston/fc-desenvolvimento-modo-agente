import type { CurrentUserReadModel } from "@/domain/user/user.queries";
import type { User } from "@/domain/user/user.entity";

export type AuthUserOutput = {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
};

export type AuthSessionOutput = {
  expiresAt: string;
};

export type AuthenticatedOutput = {
  user: AuthUserOutput;
  session: AuthSessionOutput;
  sessionToken: string;
};

export function toAuthUserOutput(user: User | CurrentUserReadModel): AuthUserOutput {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
  };
}
