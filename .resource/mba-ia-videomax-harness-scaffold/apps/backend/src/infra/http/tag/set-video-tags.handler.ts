import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { SetVideoTagsUseCase } from "@/usecase/tag/set-video-tags.usecase";

const setVideoTagsSchema = z.object({
  tagIds: z.array(z.string()),
  newTagNames: z.array(z.string()),
});

export class SetVideoTagsHandler {
  constructor(private readonly setVideoTags: SetVideoTagsUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const videoId = req.params["id"];
    if (!videoId) throw new InvalidInputError(JSON.stringify(req.params), "video id path parameter");

    const body = setVideoTagsSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(
        JSON.stringify(req.body),
        "object with tagIds: string[] and newTagNames: string[]",
      );
    }

    const output = await this.setVideoTags.execute({
      actorId: user.id,
      videoId,
      tagIds: body.data.tagIds,
      newTagNames: body.data.newTagNames,
    });
    return { status: 200, body: output };
  }
}
