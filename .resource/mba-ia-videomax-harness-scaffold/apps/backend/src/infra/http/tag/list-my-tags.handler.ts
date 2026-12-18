import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { ListMyTagsUseCase } from "@/usecase/tag/list-my-tags.usecase";

export class ListMyTagsHandler {
  constructor(private readonly listMyTags: ListMyTagsUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const output = await this.listMyTags.execute({ actorId: user.id, page: 1, pageSize: 200 });
    return { status: 200, body: output };
  }
}
