export type AdminCleanupTarget = {
  videoId: string;
  storagePath: string;
  thumbnailPath: string | null;
};

export type AdminCleanupReport = {
  userId: string;
  attempted: number;
  failed: { path: string; videoId: string; reason: string }[];
};

export interface AdminCleanupGateway {
  cleanupVideoArtifacts(input: {
    userId: string;
    targets: AdminCleanupTarget[];
  }): Promise<AdminCleanupReport>;
}
