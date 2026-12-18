export type MediaMetadata = {
  durationSeconds: number;
  containerFormat: string;
};

export interface MediaMetadataGateway {
  probe(input: { storagePath: string; originalFilename: string }): Promise<MediaMetadata>;
}
