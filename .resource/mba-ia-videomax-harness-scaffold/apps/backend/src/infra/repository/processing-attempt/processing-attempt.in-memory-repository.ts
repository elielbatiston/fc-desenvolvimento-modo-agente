import type { ProcessingAttempt } from "@/domain/processing-attempt/processing-attempt.entity";
import type { ProcessingAttemptRepository } from "@/domain/processing-attempt/processing-attempt.repository";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";

export class InMemoryProcessingAttemptRepository implements ProcessingAttemptRepository {
  private readonly attempts: ProcessingAttempt[] = [];

  append(attempt: ProcessingAttempt): Promise<void> {
    this.attempts.push(attempt);
    return Promise.resolve();
  }

  countForVideoStage(videoId: string, stage: ProcessingStageValue): Promise<number> {
    const count = this.attempts.filter((a) => a.videoId === videoId && a.stage === stage).length;
    return Promise.resolve(count);
  }

  findByVideoId(videoId: string): Promise<ProcessingAttempt[]> {
    return Promise.resolve(this.attempts.filter((a) => a.videoId === videoId));
  }

  all(): ProcessingAttempt[] {
    return [...this.attempts];
  }
}
