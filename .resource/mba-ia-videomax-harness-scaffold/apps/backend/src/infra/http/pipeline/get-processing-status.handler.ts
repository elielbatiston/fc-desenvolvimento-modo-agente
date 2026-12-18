import { z } from "zod";
import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { GetVideoProcessingStatusUseCase } from "@/usecase/pipeline/get-video-processing-status.usecase";

const paramsSchema = z.object({ id: z.string().uuid() });

export class GetProcessingStatusHandler {
  constructor(private readonly getStatus: GetVideoProcessingStatusUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const params = paramsSchema.parse(req.params);
    const out = await this.getStatus.execute({ actorId: user.id, videoId: params.id });
    return { status: 200, body: out };
  }
}
