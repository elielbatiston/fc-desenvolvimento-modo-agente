import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import type { GetVideoThumbnailUseCase } from "@/usecase/video/get-video-thumbnail.usecase";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

const thumbnailFilename = /^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.jpg$/i;

export class GetThumbnailHandler {
  constructor(private readonly getVideoThumbnail: GetVideoThumbnailUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const filename = req.params["filename"] ?? "";
    const videoId = videoIdFromFilename(filename);
    const thumbnail = await this.getVideoThumbnail.execute({ actorId: user.id, videoId });
    return {
      status: 200,
      body: Buffer.from(thumbnail.bytes),
      headers: {
        "cache-control": "private, max-age=60",
        "content-type": "image/jpeg",
      },
    };
  }
}

function videoIdFromFilename(filename: string): string {
  const match = thumbnailFilename.exec(filename);
  if (!match?.[1]) {
    throw new InvalidInputError(filename, "thumbnail filename shaped as <video-id>.jpg");
  }
  return match[1];
}
