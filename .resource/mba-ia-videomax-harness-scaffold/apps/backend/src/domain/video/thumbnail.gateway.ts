export type ThumbnailResult =
  | { state: "ready"; path: string }
  | { state: "placeholder"; path: null };

export interface ThumbnailGateway {
  extract(input: {
    storagePath: string;
    videoId: string;
    durationSeconds: number;
    originalFilename: string;
  }): Promise<ThumbnailResult>;
}
