import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { ListFoldersUseCase } from "@/usecase/folder/list-folders.usecase";

export class ListFoldersHandler {
  constructor(private readonly listFolders: ListFoldersUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const output = await this.listFolders.execute({ actorId: user.id, page: 1, pageSize: 200 });
    return { status: 200, body: output };
  }
}
