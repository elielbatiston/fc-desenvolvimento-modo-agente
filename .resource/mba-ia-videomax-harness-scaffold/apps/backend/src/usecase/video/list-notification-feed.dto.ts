import type { PageInput } from "@/domain/_shared/pagination";
import type { NotificationFeedEntry } from "@/domain/video/notification-feed.queries";

// The notification feed is bounded by definition (active processing + last 60
// minutes of terminals), so it does not paginate at the network boundary. The
// `PageInput` shape is included to honor the project's list-use-case
// architecture rule; the use case currently ignores the values and always
// returns every eligible entry for the actor.
export type ListNotificationFeedInput = PageInput & {
  actorId: string;
};

export type ListNotificationFeedOutput = {
  entries: NotificationFeedEntry[];
};
