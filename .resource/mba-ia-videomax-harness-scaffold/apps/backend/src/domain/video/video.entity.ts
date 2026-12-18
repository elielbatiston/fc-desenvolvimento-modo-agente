import { InvalidStageTransitionError, VideoNotFailedError } from "./errors";
import { ProcessingStage, type ProcessingStageValue } from "./processing-stage.vo";
import { VideoFormat, type VideoFormatValue } from "./video-format.vo";
import { VideoDescription } from "./video-description.vo";
import { VideoId } from "./video-id.vo";
import { VideoStatus, type VideoStatusValue } from "./video-status.vo";
import { VideoTitle } from "./video-title.vo";

export type ThumbnailState = "ready" | "placeholder";

type CreateVideoProps = {
  userId: string;
  originalFilename: string;
  fileSizeBytes: number;
  containerFormat: string;
  storagePath: string;
  uploadedAt?: Date;
};

type RestoreVideoProps = CreateVideoProps & {
  id: string;
  title: string;
  description: string;
  durationSeconds: number | null;
  thumbnailPath: string | null;
  thumbnailState: ThumbnailState;
  status: VideoStatusValue;
  failureReason: string | null;
  updatedAt: Date;
  currentStage?: ProcessingStageValue | null;
  currentAttempt?: number;
  nextAttemptAt?: Date | null;
  leaseOwner?: string | null;
  leaseExpiresAt?: Date | null;
  detectedLanguage?: string | null;
  folderId?: string | null;
};

export class Video {
  private constructor(
    private readonly videoId: VideoId,
    private readonly ownerId: string,
    private readonly filename: string,
    private videoTitle: VideoTitle,
    private videoDescription: VideoDescription,
    private readonly bytes: number,
    private videoDuration: number | null,
    private videoFormat: VideoFormat,
    private readonly originalStoragePath: string,
    private imagePath: string | null,
    private imageState: ThumbnailState,
    private videoStatus: VideoStatus,
    private reason: string | null,
    private readonly uploaded: Date,
    private updated: Date,
    private stage: ProcessingStage,
    private attempt: number,
    private nextAttempt: Date | null,
    private owner: string | null,
    private leaseUntil: Date | null,
    private language: string | null,
    private folder: string | null,
  ) {}

  static create(props: CreateVideoProps): Video {
    const now = props.uploadedAt ?? new Date();
    return new Video(
      VideoId.generate(),
      props.userId,
      props.originalFilename,
      VideoTitle.fromFilename(props.originalFilename),
      VideoDescription.create(""),
      props.fileSizeBytes,
      null,
      VideoFormat.create(props.containerFormat),
      props.storagePath,
      null,
      "placeholder",
      VideoStatus.validating(),
      null,
      now,
      now,
      ProcessingStage.validate(),
      0,
      now,
      null,
      null,
      null,
      null,
    );
  }

  static restore(props: RestoreVideoProps): Video {
    return new Video(
      VideoId.from(props.id),
      props.userId,
      props.originalFilename,
      VideoTitle.create(props.title),
      VideoDescription.create(props.description),
      props.fileSizeBytes,
      props.durationSeconds,
      VideoFormat.create(props.containerFormat),
      props.storagePath,
      props.thumbnailPath,
      props.thumbnailState,
      VideoStatus.create(props.status),
      props.failureReason,
      props.uploadedAt ?? props.updatedAt,
      props.updatedAt,
      props.currentStage ? ProcessingStage.create(props.currentStage) : ProcessingStage.validate(),
      props.currentAttempt ?? 0,
      props.nextAttemptAt ?? null,
      props.leaseOwner ?? null,
      props.leaseExpiresAt ?? null,
      props.detectedLanguage ?? null,
      props.folderId ?? null,
    );
  }

  recordMediaMetadata(input: { durationSeconds: number; containerFormat: string; at?: Date }): void {
    this.videoDuration = input.durationSeconds;
    this.videoFormat = VideoFormat.create(input.containerFormat);
    this.updated = input.at ?? new Date();
  }

  recordThumbnail(path: string, at: Date = new Date()): void {
    this.imagePath = path;
    this.imageState = "ready";
    this.updated = at;
  }

  keepPlaceholderThumbnail(at: Date = new Date()): void {
    this.imagePath = null;
    this.imageState = "placeholder";
    this.updated = at;
  }

  markFailed(reason: string, at: Date = new Date()): void {
    this.videoStatus = VideoStatus.failed();
    this.reason = reason;
    this.updated = at;
    this.nextAttempt = null;
  }

  beginStage(stage: ProcessingStageValue, at: Date = new Date()): void {
    if (stage === "validate") {
      this.videoStatus = VideoStatus.validating();
    } else if (stage === "transcribe") {
      this.videoStatus = VideoStatus.transcribing();
    } else if (stage === "summarize") {
      this.videoStatus = VideoStatus.summarizing();
    } else {
      throw new InvalidStageTransitionError(this.stage.value, stage);
    }
    this.stage = ProcessingStage.create(stage);
    this.attempt = 0;
    this.nextAttempt = at;
    this.reason = null;
    this.updated = at;
  }

  recordTranscription(detectedLanguage: string | null, at: Date = new Date()): void {
    this.language = detectedLanguage;
    this.updated = at;
  }

  recordSummary(at: Date = new Date()): void {
    this.updated = at;
  }

  markReady(at: Date = new Date()): void {
    this.videoStatus = VideoStatus.ready();
    this.stage = ProcessingStage.done();
    this.reason = null;
    this.nextAttempt = null;
    this.attempt = 0;
    this.owner = null;
    this.leaseUntil = null;
    this.updated = at;
  }

  recordAttemptFailure(reason: string, at: Date = new Date()): void {
    if (this.attempt < 3) this.attempt += 1;
    this.reason = reason;
    this.updated = at;
  }

  scheduleRetry(when: Date, at: Date = new Date()): void {
    this.nextAttempt = when;
    this.reason = null;
    this.updated = at;
  }

  markStageFinallyFailed(reason: string, at: Date = new Date()): void {
    this.videoStatus = VideoStatus.failed();
    this.reason = reason;
    this.nextAttempt = null;
    this.owner = null;
    this.leaseUntil = null;
    this.updated = at;
  }

  resetForUserRetry(at: Date = new Date()): void {
    if (this.videoStatus.value !== "failed") throw new VideoNotFailedError(this.videoId.value, this.videoStatus.value);
    const failedStage = this.stage.value;
    if (failedStage === "validate") this.videoStatus = VideoStatus.validating();
    else if (failedStage === "transcribe") this.videoStatus = VideoStatus.transcribing();
    else if (failedStage === "summarize") this.videoStatus = VideoStatus.summarizing();
    else this.videoStatus = VideoStatus.validating();
    this.attempt = 0;
    this.reason = null;
    this.nextAttempt = at;
    this.owner = null;
    this.leaseUntil = null;
    this.updated = at;
  }

  claim(workerId: string, leaseExpiresAt: Date, at: Date = new Date()): void {
    this.owner = workerId;
    this.leaseUntil = leaseExpiresAt;
    this.updated = at;
  }

  renewLease(leaseExpiresAt: Date, at: Date = new Date()): void {
    this.leaseUntil = leaseExpiresAt;
    this.updated = at;
  }

  releaseLease(at: Date = new Date()): void {
    this.owner = null;
    this.leaseUntil = null;
    this.updated = at;
  }

  rename(title: string, at: Date = new Date()): void {
    this.videoTitle = VideoTitle.create(title);
    this.updated = at;
  }

  updateDescription(description: string, at: Date = new Date()): void {
    this.videoDescription = VideoDescription.create(description);
    this.updated = at;
  }

  assignToFolder(folderId: string | null, at: Date = new Date()): void {
    this.folder = folderId;
    this.updated = at;
  }

  resetToValidating(at: Date = new Date()): void {
    if (this.videoStatus.value !== "failed") throw new VideoNotFailedError(this.id, this.videoStatus.value);
    this.videoStatus = VideoStatus.validating();
    this.reason = null;
    this.updated = at;
  }

  get id(): string {
    return this.videoId.value;
  }

  get userId(): string {
    return this.ownerId;
  }

  get originalFilename(): string {
    return this.filename;
  }

  get title(): string {
    return this.videoTitle.value;
  }

  get description(): string {
    return this.videoDescription.value;
  }

  get fileSizeBytes(): number {
    return this.bytes;
  }

  get durationSeconds(): number | null {
    return this.videoDuration;
  }

  get containerFormat(): VideoFormatValue {
    return this.videoFormat.value;
  }

  get storagePath(): string {
    return this.originalStoragePath;
  }

  get thumbnailPath(): string | null {
    return this.imagePath;
  }

  get thumbnailState(): ThumbnailState {
    return this.imageState;
  }

  get status(): VideoStatusValue {
    return this.videoStatus.value;
  }

  get failureReason(): string | null {
    return this.reason;
  }

  get uploadedAt(): Date {
    return this.uploaded;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  get currentStage(): ProcessingStageValue {
    return this.stage.value;
  }

  get currentAttempt(): number {
    return this.attempt;
  }

  get nextAttemptAt(): Date | null {
    return this.nextAttempt;
  }

  get leaseOwner(): string | null {
    return this.owner;
  }

  get leaseExpiresAt(): Date | null {
    return this.leaseUntil;
  }

  get detectedLanguage(): string | null {
    return this.language;
  }

  get folderId(): string | null {
    return this.folder;
  }

  toJSON(): never {
    throw new Error("Do not serialize Video directly. Use a video output DTO.");
  }
}
