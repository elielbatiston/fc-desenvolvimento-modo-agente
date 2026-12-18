import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { RenameTagUseCase } from "@/usecase/tag/rename-tag.usecase";

const renameTagSchema = z.object({ name: z.string() });

export class RenameTagHandler {
  constructor(private readonly renameTag: RenameTagUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const body = renameTagSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "object with string name");
    }
    const tagId = req.params["id"];
    if (!tagId) throw new InvalidInputError(JSON.stringify(req.params), "tag id path parameter");

    const output = await this.renameTag.execute({ actorId: user.id, tagId, name: body.data.name });
    return { status: 200, body: output };
  }
}
