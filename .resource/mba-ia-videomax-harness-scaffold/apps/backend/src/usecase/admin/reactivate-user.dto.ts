export type ReactivateUserInput = {
  actorId: string;
  actorIsAdmin: boolean;
  targetUserId: string;
};

export type ReactivateUserOutput = {
  user: {
    id: string;
    status: "active";
    updatedAt: string;
  };
};
