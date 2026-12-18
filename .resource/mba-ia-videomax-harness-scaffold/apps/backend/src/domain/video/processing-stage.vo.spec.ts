import { describe, expect, it } from "vitest";
import { ProcessingStage } from "./processing-stage.vo";
import { InvalidProcessingStageError } from "./errors";

describe("ProcessingStage", () => {
  it("accepts_known_stages", () => {
    for (const value of ["validate", "transcribe", "summarize", "done"] as const) {
      expect(ProcessingStage.create(value).value).toBe(value);
    }
  });

  it("next_returns_subsequent_stage", () => {
    expect(ProcessingStage.validate().next().value).toBe("transcribe");
    expect(ProcessingStage.transcribe().next().value).toBe("summarize");
    expect(ProcessingStage.summarize().next().value).toBe("done");
    expect(ProcessingStage.done().next().value).toBe("done");
  });

  it("rejects_unknown_stage_with_offending_value", () => {
    expect(() => ProcessingStage.create("invalid")).toThrowError(InvalidProcessingStageError);
    try {
      ProcessingStage.create("invalid");
    } catch (error) {
      expect((error as Error).message).toContain("invalid");
    }
  });

  it("isTerminal_only_for_done", () => {
    expect(ProcessingStage.done().isTerminal()).toBe(true);
    expect(ProcessingStage.validate().isTerminal()).toBe(false);
  });
});
