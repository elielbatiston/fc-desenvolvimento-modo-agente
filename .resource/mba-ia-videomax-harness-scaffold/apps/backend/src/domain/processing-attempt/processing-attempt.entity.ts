import { Id } from "@/domain/_shared/id.vo";
import type { ProcessingStageValue } from "@/domain/video/processing-stage.vo";
import { InvalidAttemptOutcomeError } from "./errors";

export type AttemptOutcome = "succeeded" | "failed" | "transient_failed";

const OUTCOMES: AttemptOutcome[] = ["succeeded", "failed", "transient_failed"];

type CreateProps = {
  videoId: string;
  stage: ProcessingStageValue;
  attemptNumber: number;
  outcome: AttemptOutcome;
  failureReason: string | null;
  startedAt: Date;
  endedAt: Date | null;
};

type RestoreProps = CreateProps & {
  id: string;
};

export class ProcessingAttempt {
  private constructor(
    private readonly attemptId: string,
    private readonly video: string,
    private readonly stageValue: ProcessingStageValue,
    private readonly number: number,
    private readonly outcomeValue: AttemptOutcome,
    private readonly reason: string | null,
    private readonly startedAtValue: Date,
    private readonly endedAtValue: Date | null,
  ) {}

  static create(props: CreateProps): ProcessingAttempt {
    if (!OUTCOMES.includes(props.outcome)) {
      throw new InvalidAttemptOutcomeError(props.outcome);
    }
    return new ProcessingAttempt(
      Id.generateValue(),
      props.videoId,
      props.stage,
      props.attemptNumber,
      props.outcome,
      props.failureReason,
      props.startedAt,
      props.endedAt,
    );
  }

  static restore(props: RestoreProps): ProcessingAttempt {
    if (!OUTCOMES.includes(props.outcome)) {
      throw new InvalidAttemptOutcomeError(props.outcome);
    }
    return new ProcessingAttempt(
      props.id,
      props.videoId,
      props.stage,
      props.attemptNumber,
      props.outcome,
      props.failureReason,
      props.startedAt,
      props.endedAt,
    );
  }

  get id(): string {
    return this.attemptId;
  }

  get videoId(): string {
    return this.video;
  }

  get stage(): ProcessingStageValue {
    return this.stageValue;
  }

  get attemptNumber(): number {
    return this.number;
  }

  get outcome(): AttemptOutcome {
    return this.outcomeValue;
  }

  get failureReason(): string | null {
    return this.reason;
  }

  get startedAt(): Date {
    return this.startedAtValue;
  }

  get endedAt(): Date | null {
    return this.endedAtValue;
  }
}
