export type GetVideoThumbnailInput = {
  actorId: string;
  videoId: string;
};

export type GetVideoThumbnailOutput = {
  bytes: Uint8Array;
};
