export type GetAdminMetricsInput = {
  actorId: string;
  actorIsAdmin: boolean;
};

export type GetAdminMetricsOutput = {
  totalUsers: number;
  totalVideos: number;
};
