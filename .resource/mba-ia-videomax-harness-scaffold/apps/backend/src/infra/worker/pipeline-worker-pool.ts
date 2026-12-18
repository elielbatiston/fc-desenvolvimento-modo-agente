import type { PipelineWorker } from "./pipeline-worker";

export class PipelineWorkerPool {
  constructor(private readonly workers: PipelineWorker[]) {}

  start(): void {
    for (const worker of this.workers) worker.start();
  }

  async stop(): Promise<void> {
    await Promise.all(this.workers.map((worker) => worker.stop()));
  }

  async tickAll(): Promise<number> {
    let didWork = 0;
    for (const worker of this.workers) {
      if (await worker.tick()) didWork += 1;
    }
    return didWork;
  }

  size(): number {
    return this.workers.length;
  }
}
