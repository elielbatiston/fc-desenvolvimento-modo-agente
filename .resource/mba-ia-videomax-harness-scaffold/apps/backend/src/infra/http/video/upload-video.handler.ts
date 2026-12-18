import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import type { UploadVideoUseCase } from "@/usecase/video/upload-video.usecase";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";

export class UploadVideoHandler {
  constructor(private readonly uploadVideo: UploadVideoUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    if (!req.file) throw new InvalidInputError("missing file", "exactly one multipart file field named file");
    if (req.file.fieldName !== "file") {
      throw new InvalidInputError(req.file.fieldName, "multipart file field named file");
    }

    const output = await this.uploadVideo.execute({
      actorId: user.id,
      originalFilename: req.file.filename,
      content: req.file.content,
      reportedSizeBytes: req.file.reportedSizeBytes,
    });
    return { status: 201, body: output };
  }
}
