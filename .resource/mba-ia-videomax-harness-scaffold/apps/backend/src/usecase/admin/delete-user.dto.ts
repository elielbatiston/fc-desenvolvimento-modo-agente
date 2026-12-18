export type DeleteUserInput = {
  actorId: string;
  actorIsAdmin: boolean;
  targetUserId: string;
  confirmEmail: string;
};

export type DeleteUserOutput = {
  deletedUserId: string;
};
