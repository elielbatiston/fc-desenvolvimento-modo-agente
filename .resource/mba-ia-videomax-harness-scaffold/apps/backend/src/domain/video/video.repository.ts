import type { Video } from "./video.entity";
import type { VideoId } from "./video-id.vo";

export type ClaimNextInput = {
  workerId: string;
  leaseUntil: Date;
  now: Date;
};

export interface VideoRepository {
  findById(id: VideoId): Promise<Video | null>;
  findByOwner(userId: string): Promise<Video[]>;
  save(video: Video): Promise<void>;
  delete(id: VideoId): Promise<boolean>;
  claimNextProcessable(input: ClaimNextInput): Promise<Video | null>;
  findByLease(workerId: string): Promise<Video[]>;
  findDueForRetry(now: Date): Promise<Video[]>;
  releaseLease(id: VideoId): Promise<void>;
}
