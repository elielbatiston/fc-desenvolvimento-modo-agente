export type SuspendUserInput = {
  actorId: string;
  actorIsAdmin: boolean;
  targetUserId: string;
};

export type SuspendUserOutput = {
  user: {
    id: string;
    status: "suspended";
    updatedAt: string;
  };
};
