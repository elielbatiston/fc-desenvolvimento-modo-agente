import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import { toVideoMutationOutput } from "./video-action.dto";
import type { RenameVideoInput, RenameVideoOutput } from "./rename-video.dto";

export class RenameVideoUseCase {
  constructor(private readonly videos: VideoRepository) {}

  async execute(input: RenameVideoInput): Promise<RenameVideoOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video || video.userId !== input.actorId) throw new VideoNotFoundError(input.videoId);

    video.rename(input.title);
    await this.videos.save(video);
    return toVideoMutationOutput(video);
  }
}
