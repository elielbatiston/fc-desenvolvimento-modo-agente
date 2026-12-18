import { z } from "zod";
import { InvalidProcessingStageError } from "./errors";

export type ProcessingStageValue = "validate" | "transcribe" | "summarize" | "done";

const stageSchema = z.enum(["validate", "transcribe", "summarize", "done"]);
const ORDER: ProcessingStageValue[] = ["validate", "transcribe", "summarize", "done"];

export class ProcessingStage {
  private constructor(private readonly stage: ProcessingStageValue) {}

  static create(value: string): ProcessingStage {
    const parsed = stageSchema.safeParse(value);
    if (!parsed.success) throw new InvalidProcessingStageError(value);
    return new ProcessingStage(parsed.data);
  }

  static validate(): ProcessingStage {
    return new ProcessingStage("validate");
  }

  static transcribe(): ProcessingStage {
    return new ProcessingStage("transcribe");
  }

  static summarize(): ProcessingStage {
    return new ProcessingStage("summarize");
  }

  static done(): ProcessingStage {
    return new ProcessingStage("done");
  }

  next(): ProcessingStage {
    const index = ORDER.indexOf(this.stage);
    if (index === -1 || index >= ORDER.length - 1) return ProcessingStage.done();
    return new ProcessingStage(ORDER[index + 1] as ProcessingStageValue);
  }

  isTerminal(): boolean {
    return this.stage === "done";
  }

  equals(other: ProcessingStage): boolean {
    return this.stage === other.stage;
  }

  get value(): ProcessingStageValue {
    return this.stage;
  }
}
