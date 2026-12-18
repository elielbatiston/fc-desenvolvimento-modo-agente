import type { Video } from "@/domain/video/video.entity";
import type { VideoId } from "@/domain/video/video-id.vo";
import type { ClaimNextInput, VideoRepository } from "@/domain/video/video.repository";

export class InMemoryVideoRepository implements VideoRepository {
  private readonly videos = new Map<string, Video>();

  constructor(initialVideos: Video[] = []) {
    for (const video of initialVideos) this.videos.set(video.id, video);
  }

  findById(id: VideoId): Promise<Video | null> {
    return Promise.resolve(this.videos.get(id.value) ?? null);
  }

  findByOwner(userId: string): Promise<Video[]> {
    const owned = [...this.videos.values()].filter((video) => video.userId === userId);
    return Promise.resolve(owned.sort((left, right) => sortByUploadedAtDesc(left, right)));
  }

  save(video: Video): Promise<void> {
    this.videos.set(video.id, video);
    return Promise.resolve();
  }

  delete(id: VideoId): Promise<boolean> {
    return Promise.resolve(this.videos.delete(id.value));
  }

  claimNextProcessable(input: ClaimNextInput): Promise<Video | null> {
    const eligible = [...this.videos.values()]
      .filter((video) => isEligibleForPickup(video, input.now))
      .sort((left, right) => sortByNextAttempt(left, right));
    const candidate = eligible[0];
    if (!candidate) return Promise.resolve(null);
    candidate.claim(input.workerId, input.leaseUntil, input.now);
    return Promise.resolve(candidate);
  }

  findByLease(workerId: string): Promise<Video[]> {
    const owned = [...this.videos.values()].filter((video) => video.leaseOwner === workerId);
    return Promise.resolve(owned);
  }

  findDueForRetry(now: Date): Promise<Video[]> {
    const due = [...this.videos.values()].filter((video) => {
      if (video.status === "ready" || video.status === "failed") return false;
      if (video.leaseOwner !== null && video.leaseExpiresAt !== null && video.leaseExpiresAt > now) {
        return false;
      }
      const next = video.nextAttemptAt;
      return next !== null && next.getTime() <= now.getTime();
    });
    return Promise.resolve(due);
  }

  releaseLease(id: VideoId): Promise<void> {
    const video = this.videos.get(id.value);
    if (video) video.releaseLease();
    return Promise.resolve();
  }

  all(): Video[] {
    return [...this.videos.values()];
  }
}

function sortByUploadedAtDesc(left: Video, right: Video): number {
  return right.uploadedAt.getTime() - left.uploadedAt.getTime();
}

function sortByNextAttempt(left: Video, right: Video): number {
  const leftAt = left.nextAttemptAt?.getTime() ?? 0;
  const rightAt = right.nextAttemptAt?.getTime() ?? 0;
  return leftAt - rightAt;
}

function isEligibleForPickup(video: Video, now: Date): boolean {
  if (video.status === "ready" || video.status === "failed") return false;
  if (video.currentStage === "done") return false;
  if (video.leaseOwner !== null && video.leaseExpiresAt !== null && video.leaseExpiresAt > now) {
    return false;
  }
  const next = video.nextAttemptAt;
  if (next === null) return false;
  return next.getTime() <= now.getTime();
}
