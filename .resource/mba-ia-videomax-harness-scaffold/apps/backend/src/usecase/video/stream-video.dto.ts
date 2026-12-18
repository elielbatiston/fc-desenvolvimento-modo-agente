import type { Readable } from "node:stream";

export type StreamVideoInput = {
  actorId: string;
  videoId: string;
};

export type StreamVideoOutput = {
  totalSize: number;
  contentType: string;
  openRange(start: number, end: number): Readable;
};
