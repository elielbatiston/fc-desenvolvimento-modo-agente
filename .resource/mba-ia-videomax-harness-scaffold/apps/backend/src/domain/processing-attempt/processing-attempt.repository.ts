import type { ProcessingAttempt } from "./processing-attempt.entity";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";

export interface ProcessingAttemptRepository {
  append(attempt: ProcessingAttempt): Promise<void>;
  countForVideoStage(videoId: string, stage: ProcessingStageValue): Promise<number>;
  findByVideoId(videoId: string): Promise<ProcessingAttempt[]>;
}
