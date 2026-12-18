type LogEntry = Record<string, unknown>;

type Sink = { info(value: LogEntry): void; error(value: LogEntry): void };

const defaultSink: Sink = {
  info(value) {
    console.log(JSON.stringify(value));
  },
  error(value) {
    console.error(JSON.stringify(value));
  },
};

export class PipelineLogger {
  constructor(private readonly sink: Sink = defaultSink) {}

  stageStarted(input: { videoId: string; stage: string; attempt: number }): void {
    this.sink.info({
      level: "info",
      event: "pipeline.stage.started",
      videoId: input.videoId,
      stage: input.stage,
      attempt: input.attempt,
      time: new Date().toISOString(),
    });
  }

  stageSucceeded(input: { videoId: string; stage: string; attempt: number }): void {
    this.sink.info({
      level: "info",
      event: "pipeline.stage.succeeded",
      videoId: input.videoId,
      stage: input.stage,
      attempt: input.attempt,
      time: new Date().toISOString(),
    });
  }

  stageRetryScheduled(input: {
    videoId: string;
    stage: string;
    attempt: number;
    nextAttemptAt: string;
    reason: string;
  }): void {
    this.sink.info({
      level: "info",
      event: "pipeline.stage.retry-scheduled",
      videoId: input.videoId,
      stage: input.stage,
      attempt: input.attempt,
      nextAttemptAt: input.nextAttemptAt,
      reason: input.reason,
      time: new Date().toISOString(),
    });
  }

  stageFinallyFailed(input: { videoId: string; stage: string; reason: string }): void {
    this.sink.error({
      level: "error",
      event: "pipeline.stage.finally-failed",
      videoId: input.videoId,
      stage: input.stage,
      reason: input.reason,
      time: new Date().toISOString(),
    });
  }
}
