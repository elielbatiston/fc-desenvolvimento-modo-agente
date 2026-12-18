import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { ListNotificationFeedUseCase } from "@/usecase/video/list-notification-feed.usecase";

type StructuredLogger = {
  info(record: Record<string, unknown>): void;
};

const defaultLogger: StructuredLogger = {
  info(record) {
    console.log(JSON.stringify(record));
  },
};

export class ListNotificationFeedHandler {
  constructor(
    private readonly listFeed: ListNotificationFeedUseCase,
    private readonly logger: StructuredLogger = defaultLogger,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) {
      this.logger.info({
        event: "video.notification_feed.unauthenticated",
        path: req.path,
      });
      throw new UnauthenticatedError();
    }
    const output = await this.listFeed.execute({ actorId: user.id, page: 1, pageSize: 50 });
    this.logger.info({
      event: "video.notification_feed.served",
      actorId: user.id,
      entryCount: output.entries.length,
    });
    return { status: 200, body: output };
  }
}
