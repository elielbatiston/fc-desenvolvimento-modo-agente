export type NotificationFeedEntry = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  thumbnailState: "ready" | "placeholder";
  status: string;
  stage: string | null;
  progressPercent: number;
  failureReason: string | null;
  terminalAt: string | null;
  uploadedAt: string;
};

export interface NotificationFeedQueries {
  findNotificationFeedForUser(actorId: string, now: Date): Promise<NotificationFeedEntry[]>;
}
