import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { CreateTagUseCase } from "@/usecase/tag/create-tag.usecase";

const createTagSchema = z.object({ name: z.string() });

export class CreateTagHandler {
  constructor(private readonly createTag: CreateTagUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const body = createTagSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "object with string name");
    }

    const output = await this.createTag.execute({ actorId: user.id, name: body.data.name });
    return { status: 201, body: output };
  }
}
