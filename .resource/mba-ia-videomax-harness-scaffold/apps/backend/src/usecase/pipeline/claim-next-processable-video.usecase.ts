import type { Clock } from "@/domain/video/clock.gateway";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type {
  ClaimNextProcessableVideoInput,
  ClaimNextProcessableVideoOutput,
} from "./claim-next-processable-video.dto";

export class ClaimNextProcessableVideoUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: ClaimNextProcessableVideoInput): Promise<ClaimNextProcessableVideoOutput> {
    const now = this.clock.now();
    const leaseUntil = new Date(now.getTime() + input.leaseTtlSeconds * 1000);
    const claimed = await this.videos.claimNextProcessable({
      workerId: input.workerId,
      leaseUntil,
      now,
    });
    if (!claimed) return null;
    return {
      videoId: claimed.id,
      stage: toRunnableStage(claimed.currentStage),
      attempt: claimed.currentAttempt,
      leaseExpiresAt: leaseUntil.toISOString(),
    };
  }
}

function toRunnableStage(stage: ProcessingStageValue): "validate" | "transcribe" | "summarize" {
  if (stage === "done") return "validate";
  return stage;
}
