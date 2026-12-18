import type { ProcessingStatusQueries } from "@/domain/video/processing-status.queries";
import { VideoNotFoundError } from "@/domain/video/errors";
import type {
  GetVideoProcessingStatusInput,
  GetVideoProcessingStatusOutput,
} from "./get-video-processing-status.dto";

export class GetVideoProcessingStatusUseCase {
  constructor(private readonly queries: ProcessingStatusQueries) {}

  async execute(input: GetVideoProcessingStatusInput): Promise<GetVideoProcessingStatusOutput> {
    const status = await this.queries.findByVideoId(input.videoId);
    if (!status || status.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }
    return {
      status: status.status,
      stage: status.stage,
      attempt: status.attempt,
      nextAttemptAt: status.nextAttemptAt,
      failureReason: status.failureReason,
      detectedLanguage: status.detectedLanguage,
    };
  }
}
