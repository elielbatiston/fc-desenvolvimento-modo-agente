import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { AssignVideoToFolderUseCase } from "@/usecase/video/assign-video-to-folder.usecase";
import type { RenameVideoUseCase } from "@/usecase/video/rename-video.usecase";
import type { UpdateVideoDescriptionUseCase } from "@/usecase/video/update-video-description.usecase";

const updateVideoSchema = z
  .object({
    title: z.string().optional(),
    description: z.string().optional(),
    folderId: z.union([z.string().uuid(), z.null()]).optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.description !== undefined ||
      value.folderId !== undefined,
  );

export class UpdateVideoHandler {
  constructor(
    private readonly renameVideo: RenameVideoUseCase,
    private readonly updateDescription: UpdateVideoDescriptionUseCase,
    private readonly assignToFolder: AssignVideoToFolderUseCase,
  ) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const body = updateVideoSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(
        JSON.stringify(req.body),
        "object with title, description, or folderId",
      );
    }
    const videoId = req.params["id"];
    if (!videoId) throw new InvalidInputError(JSON.stringify(req.params), "video id path parameter");

    let lastOutput: unknown;
    if (body.data.title !== undefined) {
      lastOutput = await this.renameVideo.execute({
        actorId: user.id,
        videoId,
        title: body.data.title,
      });
    }
    if (body.data.description !== undefined) {
      lastOutput = await this.updateDescription.execute({
        actorId: user.id,
        videoId,
        description: body.data.description,
      });
    }
    if (body.data.folderId !== undefined) {
      lastOutput = await this.assignToFolder.execute({
        actorId: user.id,
        videoId,
        folderId: body.data.folderId,
      });
    }

    return { status: 200, body: lastOutput };
  }
}
