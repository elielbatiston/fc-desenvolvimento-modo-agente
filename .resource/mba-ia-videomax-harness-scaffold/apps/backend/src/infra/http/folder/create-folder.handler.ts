import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { CreateFolderUseCase } from "@/usecase/folder/create-folder.usecase";

const createFolderSchema = z.object({ name: z.string() });

export class CreateFolderHandler {
  constructor(private readonly createFolder: CreateFolderUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const body = createFolderSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "object with string name");
    }
    const output = await this.createFolder.execute({ actorId: user.id, name: body.data.name });
    return { status: 201, body: output };
  }
}
