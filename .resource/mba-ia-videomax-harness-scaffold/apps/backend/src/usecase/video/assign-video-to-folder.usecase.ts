import { FolderNotFoundError } from "@/domain/folder/errors";
import { FolderId } from "@/domain/folder/folder-id.vo";
import type { FolderRepository } from "@/domain/folder/folder.repository";
import { VideoNotFoundError } from "@/domain/video/errors";
import { VideoId } from "@/domain/video/video-id.vo";
import type { VideoRepository } from "@/domain/video/video.repository";
import type {
  AssignVideoToFolderInput,
  AssignVideoToFolderOutput,
} from "./assign-video-to-folder.dto";

export class AssignVideoToFolderUseCase {
  constructor(
    private readonly videos: VideoRepository,
    private readonly folders: FolderRepository,
  ) {}

  async execute(input: AssignVideoToFolderInput): Promise<AssignVideoToFolderOutput> {
    const video = await this.videos.findById(VideoId.from(input.videoId));
    if (!video || video.userId !== input.actorId) {
      throw new VideoNotFoundError(input.videoId);
    }

    if (input.folderId !== null) {
      const folder = await this.folders.findById(FolderId.from(input.folderId));
      if (!folder || folder.userId !== input.actorId) {
        throw new FolderNotFoundError(input.folderId);
      }
    }

    video.assignToFolder(input.folderId);
    await this.videos.save(video);
    return {
      video: {
        id: video.id,
        title: video.title,
        description: video.description,
        folderId: video.folderId,
        updatedAt: video.updatedAt.toISOString(),
      },
    };
  }
}
