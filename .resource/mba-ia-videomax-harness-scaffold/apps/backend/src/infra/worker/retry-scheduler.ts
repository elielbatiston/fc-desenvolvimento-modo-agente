import type { Clock } from "@/domain/video/clock.gateway";
import type { VideoRepository } from "@/domain/video/video.repository";

export class RetryScheduler {
  private running = false;
  private stopped = true;

  constructor(
    private readonly videos: VideoRepository,
    private readonly clock: Clock,
    private readonly pollIntervalMs: number,
  ) {}

  async tick(): Promise<number> {
    const due = await this.videos.findDueForRetry(this.clock.now());
    return due.length;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.stopped = false;
    void this.loop();
  }

  async stop(): Promise<void> {
    this.running = false;
    while (!this.stopped) {
      await sleep(10);
    }
  }

  private async loop(): Promise<void> {
    while (this.running) {
      await this.tick().catch(() => undefined);
      await sleep(this.pollIntervalMs);
    }
    this.stopped = true;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
