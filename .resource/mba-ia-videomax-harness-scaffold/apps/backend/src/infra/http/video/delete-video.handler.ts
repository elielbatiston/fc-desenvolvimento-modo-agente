import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { DeleteVideoUseCase } from "@/usecase/video/delete-video.usecase";

export class DeleteVideoHandler {
  constructor(private readonly deleteVideo: DeleteVideoUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const videoId = req.params["id"];
    if (!videoId) throw new InvalidInputError(JSON.stringify(req.params), "video id path parameter");

    await this.deleteVideo.execute({ actorId: user.id, videoId });
    return { status: 204 };
  }
}
