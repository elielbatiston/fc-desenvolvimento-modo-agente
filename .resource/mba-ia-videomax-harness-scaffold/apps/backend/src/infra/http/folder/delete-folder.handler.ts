import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { DeleteFolderUseCase } from "@/usecase/folder/delete-folder.usecase";

export class DeleteFolderHandler {
  constructor(private readonly deleteFolder: DeleteFolderUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const folderId = req.params["id"];
    if (!folderId) {
      throw new InvalidInputError(JSON.stringify(req.params), "folder id path parameter");
    }
    await this.deleteFolder.execute({ actorId: user.id, folderId });
    return { status: 204 };
  }
}
