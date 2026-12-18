import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { DeleteTagUseCase } from "@/usecase/tag/delete-tag.usecase";

export class DeleteTagHandler {
  constructor(private readonly deleteTag: DeleteTagUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const tagId = req.params["id"];
    if (!tagId) throw new InvalidInputError(JSON.stringify(req.params), "tag id path parameter");

    await this.deleteTag.execute({ actorId: user.id, tagId });
    return { status: 204 };
  }
}
