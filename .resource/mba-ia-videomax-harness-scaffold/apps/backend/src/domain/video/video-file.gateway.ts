import type { Readable } from "node:stream";

export type VideoFileMetadata = {
  totalSize: number;
};

export interface VideoFileGateway {
  stat(path: string, videoId: string): Promise<VideoFileMetadata>;
  openRange(path: string, start: number, end: number): Readable;
}
