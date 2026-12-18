import type { ThumbnailGateway, ThumbnailResult } from "@/domain/video/thumbnail.gateway";

export class DefaultThumbnailGateway implements ThumbnailGateway {
  extract(): Promise<ThumbnailResult> {
    return Promise.resolve({ state: "placeholder", path: null });
  }
}
