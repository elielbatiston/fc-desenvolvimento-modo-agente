export interface ThumbnailFileGateway {
  read(path: string, videoId: string): Promise<Uint8Array>;
}
