export type VideoCleanupWarning = {
  videoId: string;
  paths: string[];
  message: string;
};

export interface VideoCleanupAlertGateway {
  warn(input: VideoCleanupWarning): void;
}
