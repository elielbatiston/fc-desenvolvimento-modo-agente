export type StoreOriginalVideoInput = {
  userId: string;
  videoId: string;
  originalFilename: string;
  content: AsyncIterable<Uint8Array>;
};

export type StoredOriginalVideo = {
  storagePath: string;
  fileSizeBytes: number;
};

export interface VideoStorageGateway {
  storeOriginal(input: StoreOriginalVideoInput): Promise<StoredOriginalVideo>;
  discard(path: string): Promise<void>;
}
