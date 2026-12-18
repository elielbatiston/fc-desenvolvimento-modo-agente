import type {
  ProcessingStatusQueries,
  ProcessingStatusReadModel,
} from "@/domain/video/processing-status.queries";
import type { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";

export class InMemoryProcessingStatusQueries implements ProcessingStatusQueries {
  constructor(private readonly videos: InMemoryVideoRepository) {}

  findByVideoId(videoId: string): Promise<ProcessingStatusReadModel | null> {
    const found = this.videos.all().find((video) => video.id === videoId);
    if (!found) return Promise.resolve(null);
    const stage = found.status === "ready" ? null : found.currentStage;
    return Promise.resolve({
      videoId: found.id,
      userId: found.userId,
      status: found.status,
      stage,
      attempt: found.status === "ready" ? 0 : found.currentAttempt,
      nextAttemptAt: found.nextAttemptAt?.toISOString() ?? null,
      failureReason: found.failureReason,
      detectedLanguage: found.detectedLanguage,
    });
  }
}
