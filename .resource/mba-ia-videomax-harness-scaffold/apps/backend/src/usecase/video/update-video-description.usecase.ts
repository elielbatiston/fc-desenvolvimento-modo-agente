import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import { toVideoMutationOutput } from "./video-action.dto";
import type {
  UpdateVideoDescriptionInput,
  UpdateVideoDescriptionOutput,
} from "./update-video-description.dto";

export class UpdateVideoDescriptionUseCase {
  constructor(private readonly videos: VideoRepository) {}

  async execute(input: UpdateVideoDescriptionInput): Promise<UpdateVideoDescriptionOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video || video.userId !== input.actorId) throw new VideoNotFoundError(input.videoId);

    video.updateDescription(input.description);
    await this.videos.save(video);
    return toVideoMutationOutput(video);
  }
}
