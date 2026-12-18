import type { AuthUserOutput } from "./auth-output.dto";

export type GetCurrentSessionInput = {
  sessionToken: string | null;
};

export type GetCurrentSessionOutput =
  | {
      authenticated: true;
      user: AuthUserOutput;
    }
  | {
      authenticated: false;
    };
