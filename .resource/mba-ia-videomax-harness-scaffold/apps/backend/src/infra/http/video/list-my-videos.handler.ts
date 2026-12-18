import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import { toFolderFilter } from "@/usecase/video/list-my-videos.dto";
import type { ListMyVideosUseCase } from "@/usecase/video/list-my-videos.usecase";

export class ListMyVideosHandler {
  constructor(private readonly listMyVideos: ListMyVideosUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const sort = singleQuery(req.query["sort"]);
    const tags = singleQuery(req.query["tags"]);
    const folderId = singleQuery(req.query["folderId"]);
    const tagIds = parseTagIds(tags);

    const output = await this.listMyVideos.execute({
      actorId: user.id,
      page: 1,
      pageSize: 50,
      folderFilter: toFolderFilter(folderId),
      ...(sort ? { sort } : {}),
      ...(tagIds.length > 0 ? { tagIds } : {}),
    });
    return { status: 200, body: output };
  }
}

function singleQuery(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseTagIds(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
