import type { Clock } from "@/domain/video/clock.gateway";

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
