import type { Clock } from "@/domain/video/clock.gateway";

export class ManualClock implements Clock {
  private current: Date;

  constructor(initial: Date = new Date("2026-05-02T20:00:00Z")) {
    this.current = initial;
  }

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }

  set(at: Date): void {
    this.current = new Date(at);
  }
}
