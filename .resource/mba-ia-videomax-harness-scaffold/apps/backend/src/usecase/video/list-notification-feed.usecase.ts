import type { Clock } from "@/domain/video/clock.gateway";
import type { NotificationFeedQueries } from "@/domain/video/notification-feed.queries";
import type {
  ListNotificationFeedInput,
  ListNotificationFeedOutput,
} from "./list-notification-feed.dto";

export class ListNotificationFeedUseCase {
  constructor(
    private readonly queries: NotificationFeedQueries,
    private readonly clock: Clock,
  ) {}

  async execute(input: ListNotificationFeedInput): Promise<ListNotificationFeedOutput> {
    const now = this.clock.now();
    const entries = await this.queries.findNotificationFeedForUser(input.actorId, now);
    return { entries };
  }
}
