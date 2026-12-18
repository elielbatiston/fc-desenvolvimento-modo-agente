import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { RenameFolderUseCase } from "@/usecase/folder/rename-folder.usecase";

const renameFolderSchema = z.object({ name: z.string() });

export class RenameFolderHandler {
  constructor(private readonly renameFolder: RenameFolderUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const folderId = req.params["id"];
    if (!folderId) {
      throw new InvalidInputError(JSON.stringify(req.params), "folder id path parameter");
    }
    const body = renameFolderSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "object with string name");
    }
    const output = await this.renameFolder.execute({
      actorId: user.id,
      folderId,
      name: body.data.name,
    });
    return { status: 200, body: output };
  }
}
