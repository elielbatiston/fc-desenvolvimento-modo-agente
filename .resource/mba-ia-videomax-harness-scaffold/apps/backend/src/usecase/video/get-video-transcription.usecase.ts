import type { TranscriptionRepository } from "@/domain/transcription/transcription.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type {
  GetVideoTranscriptionInput,
  GetVideoTranscriptionOutput,
  GetVideoTranscriptionSegmentOutput,
} from "./get-video-transcription.dto";

export class GetVideoTranscriptionUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly transcriptions: TranscriptionRepository,
  ) {}

  async execute(input: GetVideoTranscriptionInput): Promise<GetVideoTranscriptionOutput> {
    const id = VideoId.from(input.videoId);
    const video = await this.videos.findById(id);
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }
    const transcription = await this.transcriptions.findByVideoId(video.id);
    return {
      status: video.status,
      stage: video.status === "ready" ? null : video.currentStage,
      detectedLanguage: transcription?.detectedLanguage ?? null,
      segments: buildSegments(transcription?.segments ?? []),
    };
  }
}

function buildSegments(
  segments: { startSeconds: number; endSeconds: number; text: string }[],
): GetVideoTranscriptionSegmentOutput[] {
  return segments.map((segment, index) => ({
    index,
    startSeconds: segment.startSeconds,
    endSeconds: segment.endSeconds,
    text: segment.text,
  }));
}
