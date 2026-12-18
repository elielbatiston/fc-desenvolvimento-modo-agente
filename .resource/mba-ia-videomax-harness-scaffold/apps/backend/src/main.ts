import { pathToFileURL } from "node:url";
import type { FastifyInstance } from "fastify";

import { config } from "@/config/env";
import { NodePasswordHasherGateway } from "@/infra/gateway/node-password-hasher.gateway";
import { NodeSessionTokenGateway } from "@/infra/gateway/node-session-token.gateway";
import { FfmpegMediaMetadataGateway } from "@/infra/gateway/ffmpeg-media-metadata.gateway";
import { FfmpegThumbnailGateway } from "@/infra/gateway/ffmpeg-thumbnail.gateway";
import { FilesystemAdminCleanupGateway } from "@/infra/gateway/filesystem-admin-cleanup.gateway";
import { LocalVideoStorageGateway } from "@/infra/gateway/local-video-storage.gateway";
import { LocalThumbnailFileGateway } from "@/infra/gateway/local-thumbnail-file.gateway";
import { LocalVideoFileGateway } from "@/infra/gateway/local-video-file.gateway";
import { FfmpegAudioExtractionGateway } from "@/infra/gateway/ffmpeg-audio-extraction.gateway";
import { InMemoryAudioExtractionGateway } from "@/infra/gateway/in-memory-audio-extraction.gateway";
import { InMemoryTranscriptionGateway } from "@/infra/gateway/in-memory-transcription.gateway";
import { InMemorySummaryGateway } from "@/infra/gateway/in-memory-summary.gateway";
import { OpenAiWhisperTranscriptionGateway } from "@/infra/gateway/openai-whisper-transcription.gateway";
import { OpenAiSummaryGateway } from "@/infra/gateway/openai-summary.gateway";
import { StructuredJsonVideoCleanupAlertGateway } from "@/infra/gateway/structured-json-video-cleanup-alert.gateway";
import { GetHelloUseCase } from "@/usecase/hello/get-hello.usecase";
import { GetHealthUseCase } from "@/usecase/health/get-health.usecase";
import { DeleteUserUseCase } from "@/usecase/admin/delete-user.usecase";
import { GetAdminMetricsUseCase } from "@/usecase/admin/get-admin-metrics.usecase";
import { ListAdminUsersUseCase } from "@/usecase/admin/list-admin-users.usecase";
import { ReactivateUserUseCase } from "@/usecase/admin/reactivate-user.usecase";
import { SuspendUserUseCase } from "@/usecase/admin/suspend-user.usecase";
import { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { LoginUserUseCase } from "@/usecase/auth/login-user.usecase";
import { LogoutUserUseCase } from "@/usecase/auth/logout-user.usecase";
import { RegisterUserUseCase } from "@/usecase/auth/register-user.usecase";
import { CreateFolderUseCase } from "@/usecase/folder/create-folder.usecase";
import { DeleteFolderUseCase } from "@/usecase/folder/delete-folder.usecase";
import { ListFoldersUseCase } from "@/usecase/folder/list-folders.usecase";
import { RenameFolderUseCase } from "@/usecase/folder/rename-folder.usecase";
import { AssignVideoToFolderUseCase } from "@/usecase/video/assign-video-to-folder.usecase";
import { ListMyVideosUseCase } from "@/usecase/video/list-my-videos.usecase";
import { ListNotificationFeedUseCase } from "@/usecase/video/list-notification-feed.usecase";
import { ListMyTagsUseCase } from "@/usecase/tag/list-my-tags.usecase";
import { CreateTagUseCase } from "@/usecase/tag/create-tag.usecase";
import { RenameTagUseCase } from "@/usecase/tag/rename-tag.usecase";
import { DeleteTagUseCase } from "@/usecase/tag/delete-tag.usecase";
import { SetVideoTagsUseCase } from "@/usecase/tag/set-video-tags.usecase";
import { DeleteVideoUseCase } from "@/usecase/video/delete-video.usecase";
import { GetVideoSummaryUseCase } from "@/usecase/video/get-video-summary.usecase";
import { GetVideoThumbnailUseCase } from "@/usecase/video/get-video-thumbnail.usecase";
import { GetVideoTranscriptionUseCase } from "@/usecase/video/get-video-transcription.usecase";
import { StreamVideoUseCase } from "@/usecase/video/stream-video.usecase";
import { RenameVideoUseCase } from "@/usecase/video/rename-video.usecase";
import { UpdateVideoDescriptionUseCase } from "@/usecase/video/update-video-description.usecase";
import { UploadVideoUseCase } from "@/usecase/video/upload-video.usecase";
import { ClaimNextProcessableVideoUseCase } from "@/usecase/pipeline/claim-next-processable-video.usecase";
import { GetVideoProcessingStatusUseCase } from "@/usecase/pipeline/get-video-processing-status.usecase";
import { RetryFailedVideoUseCase } from "@/usecase/pipeline/retry-failed-video.usecase";
import { RunValidateStageUseCase } from "@/usecase/pipeline/run-validate-stage.usecase";
import { RunTranscribeStageUseCase } from "@/usecase/pipeline/run-transcribe-stage.usecase";
import { RunSummarizeStageUseCase } from "@/usecase/pipeline/run-summarize-stage.usecase";
import { GetMyPreferencesUseCase } from "@/usecase/user-preference/get-my-preferences.usecase";
import { UpdateLibraryViewModeUseCase } from "@/usecase/user-preference/update-library-view-mode.usecase";
import {
  PrismaDatabaseHealthGateway,
  type PrismaDatabaseHealthClient,
} from "@/infra/gateway/prisma-database-health.gateway";
import { DeleteUserHandler } from "@/infra/http/admin/delete-user.handler";
import { GetAdminMetricsHandler } from "@/infra/http/admin/get-admin-metrics.handler";
import { ListAdminUsersHandler } from "@/infra/http/admin/list-admin-users.handler";
import { ReactivateUserHandler } from "@/infra/http/admin/reactivate-user.handler";
import { SuspendUserHandler } from "@/infra/http/admin/suspend-user.handler";
import { GetSessionHandler } from "@/infra/http/auth/get-session.handler";
import { LoginHandler } from "@/infra/http/auth/login.handler";
import { LogoutHandler } from "@/infra/http/auth/logout.handler";
import { RegisterHandler } from "@/infra/http/auth/register.handler";
import { CreateFolderHandler } from "@/infra/http/folder/create-folder.handler";
import { DeleteFolderHandler } from "@/infra/http/folder/delete-folder.handler";
import { ListFoldersHandler } from "@/infra/http/folder/list-folders.handler";
import { RenameFolderHandler } from "@/infra/http/folder/rename-folder.handler";
import { GetHelloHandler } from "@/infra/http/hello/get-hello.handler";
import { GetHealthHandler } from "@/infra/http/health/get-health.handler";
import { GetThumbnailHandler } from "@/infra/http/media/get-thumbnail.handler";
import { StreamVideoHandler } from "@/infra/http/media/stream-video.handler";
import { GetSummaryHandler } from "@/infra/http/video/get-summary.handler";
import { GetTranscriptionHandler } from "@/infra/http/video/get-transcription.handler";
import { GetPreferencesHandler } from "@/infra/http/user-preference/get-preferences.handler";
import { ListMyVideosHandler } from "@/infra/http/video/list-my-videos.handler";
import { ListNotificationFeedHandler } from "@/infra/http/video/list-notification-feed.handler";
import { ListMyTagsHandler } from "@/infra/http/tag/list-my-tags.handler";
import { CreateTagHandler } from "@/infra/http/tag/create-tag.handler";
import { RenameTagHandler } from "@/infra/http/tag/rename-tag.handler";
import { DeleteTagHandler } from "@/infra/http/tag/delete-tag.handler";
import { SetVideoTagsHandler } from "@/infra/http/tag/set-video-tags.handler";
import {
  PrismaTagRepository,
  type PrismaTagClient,
} from "@/infra/repository/tag/tag.prisma-repository";
import {
  PrismaVideoTagRepository,
  type PrismaVideoTagClient,
} from "@/infra/repository/tag/video-tag.prisma-repository";
import {
  PrismaTagQueries,
  type PrismaTagQueriesClient,
} from "@/infra/queries/tag/tag.prisma-queries";
import { AdminOnlyMiddleware } from "@/infra/http/middleware/admin-only";
import { GetProcessingStatusHandler } from "@/infra/http/pipeline/get-processing-status.handler";
import { RetryFailedVideoHandler } from "@/infra/http/pipeline/retry-failed-video.handler";
import { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import { DeleteVideoHandler } from "@/infra/http/video/delete-video.handler";
import { UpdateLibraryViewModeHandler } from "@/infra/http/user-preference/update-library-view-mode.handler";
import { UpdateVideoHandler } from "@/infra/http/video/update-video.handler";
import { UploadVideoHandler } from "@/infra/http/video/upload-video.handler";
import { buildHttpRoutes } from "@/infra/http/index";
import { buildFastifyServer } from "@/infra/http/fastify-server";
import {
  PrismaAdminQueries,
  type PrismaAdminQueriesClient,
} from "@/infra/queries/admin/admin.prisma-queries";
import {
  PrismaSessionRepository,
  type PrismaSessionClient,
} from "@/infra/repository/session/session.prisma-repository";
import { PrismaUserQueries, type PrismaUserQueriesClient } from "@/infra/queries/user/user.prisma-queries";
import {
  PrismaFolderQueries,
  type PrismaFolderQueriesClient,
} from "@/infra/queries/folder/folder.prisma-queries";
import {
  PrismaFolderRepository,
  type PrismaFolderClient,
} from "@/infra/repository/folder/folder.prisma-repository";
import {
  PrismaVideoQueries,
  type PrismaVideoQueriesClient,
} from "@/infra/queries/video/video.prisma-queries";
import {
  PrismaUserPreferenceQueries,
  type PrismaUserPreferenceQueriesClient,
} from "@/infra/queries/user-preference/user-preference.prisma-queries";
import {
  PrismaUserRepository,
  type PrismaUserClient,
} from "@/infra/repository/user/user.prisma-repository";
import {
  PrismaVideoRepository,
  type PrismaVideoClient,
} from "@/infra/repository/video/video.prisma-repository";
import {
  PrismaTranscriptionRepository,
  type PrismaTranscriptionClient,
} from "@/infra/repository/transcription/transcription.prisma-repository";
import {
  PrismaVideoSummaryRepository,
  type PrismaVideoSummaryClient,
} from "@/infra/repository/video-summary/video-summary.prisma-repository";
import {
  PrismaProcessingAttemptRepository,
  type PrismaProcessingAttemptClient,
} from "@/infra/repository/processing-attempt/processing-attempt.prisma-repository";
import {
  PrismaProcessingStatusQueries,
  type PrismaProcessingStatusClient,
} from "@/infra/queries/processing-status/processing-status.prisma-queries";
import {
  PrismaUserPreferenceRepository,
  type PrismaUserPreferenceClient,
} from "@/infra/repository/user-preference/user-preference.prisma-repository";
import { PipelineLogger } from "@/infra/worker/pipeline-logger";
import { PipelineWorker } from "@/infra/worker/pipeline-worker";
import { PipelineWorkerPool } from "@/infra/worker/pipeline-worker-pool";
import { RetryScheduler } from "@/infra/worker/retry-scheduler";
import { SystemClock } from "@/infra/worker/clock";
import { ManualClock } from "@/infra/worker/manual-clock";
import {
  armPipelineFakes,
  pipelineFixturePathsFromRoot,
} from "@/infra/gateway/pipeline-fixture-arming";
import { buildPipelineTestRoutes } from "@/infra/http/pipeline/pipeline-test.routes";
import type { Clock } from "@/domain/video/clock.gateway";

type PrismaAppClient = PrismaDatabaseHealthClient &
  PrismaUserClient &
  PrismaUserQueriesClient &
  PrismaSessionClient &
  PrismaVideoClient &
  PrismaVideoQueriesClient &
  PrismaAdminQueriesClient &
  PrismaTranscriptionClient &
  PrismaVideoSummaryClient &
  PrismaProcessingAttemptClient &
  PrismaProcessingStatusClient &
  PrismaUserPreferenceClient &
  PrismaUserPreferenceQueriesClient &
  PrismaTagClient &
  PrismaTagQueriesClient &
  PrismaVideoTagClient &
  PrismaFolderClient &
  PrismaFolderQueriesClient & {
    $disconnect: () => Promise<void>;
  };

type PrismaClientConstructor = new (options: {
  datasources: { db: { url: string } };
}) => PrismaAppClient;

type PrismaClientModule = {
  PrismaClient: PrismaClientConstructor;
};

export async function bootstrap(): Promise<FastifyInstance> {
  const prismaModule = (await import("@prisma/client")) as unknown as PrismaClientModule;
  const prisma = new prismaModule.PrismaClient({
    datasources: { db: { url: config.databaseUrl } },
  });
  const sessionCookie = {
    name: config.sessionCookieName,
    maxAgeSeconds: config.sessionTtlDays * 24 * 60 * 60,
    secure: config.nodeEnv === "production",
  };
  const databaseHealth = new PrismaDatabaseHealthGateway(prisma);
  const users = new PrismaUserRepository(prisma);
  const userQueries = new PrismaUserQueries(prisma);
  const sessions = new PrismaSessionRepository(prisma);
  const videos = new PrismaVideoRepository(prisma);
  const folderOverride = parseFolderOverride(config.libraryFilterFolderOverride);
  const videoQueries = new PrismaVideoQueries(prisma, config.videoPublicPath, folderOverride);
  const tags = new PrismaTagRepository(prisma);
  const tagQueries = new PrismaTagQueries(prisma);
  const videoTags = new PrismaVideoTagRepository(prisma);
  const folders = new PrismaFolderRepository(prisma);
  const folderQueries = new PrismaFolderQueries(prisma);
  const adminQueries = new PrismaAdminQueries(prisma);
  const cleanupFailureSubstring = config.adminCleanupFailurePathSubstring;
  const adminCleanup = new FilesystemAdminCleanupGateway(
    undefined,
    cleanupFailureSubstring && cleanupFailureSubstring.length > 0
      ? (path: string): void => {
          if (path.includes(cleanupFailureSubstring)) {
            throw new Error(`F12 cleanup-failure override armed for path: ${path}`);
          }
        }
      : undefined,
  );
  const transcriptions = new PrismaTranscriptionRepository(prisma);
  const summaries = new PrismaVideoSummaryRepository(prisma);
  const attempts = new PrismaProcessingAttemptRepository(prisma);
  const processingStatus = new PrismaProcessingStatusQueries(prisma);
  const preferences = new PrismaUserPreferenceRepository(prisma);
  const preferenceQueries = new PrismaUserPreferenceQueries(prisma);
  const passwordHasher = new NodePasswordHasherGateway();
  const sessionTokens = new NodeSessionTokenGateway();
  const storage = new LocalVideoStorageGateway(
    config.videoStorageRoot,
    config.f04CleanupFailureVideoId,
  );
  const cleanupAlerts = new StructuredJsonVideoCleanupAlertGateway();
  const media = new FfmpegMediaMetadataGateway(config.ffprobePath);
  const thumbnails = new FfmpegThumbnailGateway(config.ffmpegPath, config.videoStorageRoot);
  const thumbnailFiles = new LocalThumbnailFileGateway();
  const videoFiles = new LocalVideoFileGateway();
  const fakeAudio = config.openaiUseFake ? new InMemoryAudioExtractionGateway() : null;
  const fakeTranscriber = config.openaiUseFake ? new InMemoryTranscriptionGateway() : null;
  const fakeSummarizer = config.openaiUseFake ? new InMemorySummaryGateway() : null;
  const audio =
    fakeAudio ??
    new FfmpegAudioExtractionGateway(
      config.ffmpegPath,
      config.videoStorageRoot,
      Math.floor(config.audioExtractMaxMb * 1024 * 1024),
    );
  const transcriber =
    fakeTranscriber ??
    new OpenAiWhisperTranscriptionGateway({
      apiKey: config.openaiApiKey,
      model: config.whisperModel,
    });
  const summarizer =
    fakeSummarizer ??
    new OpenAiSummaryGateway({ apiKey: config.openaiApiKey, model: config.summaryModel });
  // ManualClock is selected when test endpoints are enabled so the contract's
  // retry-backoff items can advance time deterministically without sleeping.
  const manualClock = config.pipelineTestEndpoints ? new ManualClock(new Date()) : null;
  const clock: Clock = manualClock ?? new SystemClock();
  const sessionTtlMs = sessionCookie.maxAgeSeconds * 1000;
  const getHello = new GetHelloUseCase();
  const getHealth = new GetHealthUseCase(databaseHealth);
  const registerUser = new RegisterUserUseCase(
    users,
    sessions,
    passwordHasher,
    sessionTokens,
    sessionTtlMs,
  );
  const loginUser = new LoginUserUseCase(
    users,
    sessions,
    passwordHasher,
    sessionTokens,
    sessionTtlMs,
  );
  const logoutUser = new LogoutUserUseCase(sessions, sessionTokens);
  const getCurrentSession = new GetCurrentSessionUseCase(sessions, userQueries, sessionTokens);
  const uploadVideo = new UploadVideoUseCase(videos, storage, media, thumbnails, {
    maxVideoBytes: config.maxVideoBytes,
    maxDurationSeconds: config.maxVideoDurationSeconds,
    publicMediaPath: config.videoPublicPath,
  });
  const listMyVideos = new ListMyVideosUseCase(videoQueries);
  const listNotificationFeed = new ListNotificationFeedUseCase(videoQueries, clock);
  const listMyTags = new ListMyTagsUseCase(tagQueries);
  const createTag = new CreateTagUseCase(tags);
  const renameTag = new RenameTagUseCase(tags);
  const deleteTag = new DeleteTagUseCase(tags);
  const setVideoTags = new SetVideoTagsUseCase(videos, tags, videoTags);
  const getAdminMetrics = new GetAdminMetricsUseCase(adminQueries);
  const listAdminUsers = new ListAdminUsersUseCase(adminQueries);
  const suspendUser = new SuspendUserUseCase(users, sessions);
  const reactivateUser = new ReactivateUserUseCase(users);
  const deleteUser = new DeleteUserUseCase(users, adminQueries, adminCleanup);
  const claimNext = new ClaimNextProcessableVideoUseCase(videos, clock);
  const validateStage = new RunValidateStageUseCase(videos, attempts, media, audio, clock);
  const transcribeStage = new RunTranscribeStageUseCase(
    videos,
    transcriptions,
    attempts,
    audio,
    transcriber,
    clock,
  );
  const summarizeStage = new RunSummarizeStageUseCase(
    videos,
    transcriptions,
    summaries,
    attempts,
    summarizer,
    clock,
  );
  const retryFailedVideo = new RetryFailedVideoUseCase(videos, clock);
  const getProcessingStatus = new GetVideoProcessingStatusUseCase(processingStatus);
  const renameVideo = new RenameVideoUseCase(videos);
  const updateVideoDescription = new UpdateVideoDescriptionUseCase(videos);
  const assignVideoToFolder = new AssignVideoToFolderUseCase(videos, folders);
  const deleteVideo = new DeleteVideoUseCase(videos, storage, cleanupAlerts);
  const createFolder = new CreateFolderUseCase(folders);
  const listFolders = new ListFoldersUseCase(folderQueries);
  const renameFolder = new RenameFolderUseCase(folders, folderQueries);
  const deleteFolder = new DeleteFolderUseCase(folders);
  const getVideoThumbnail = new GetVideoThumbnailUseCase(videos, thumbnailFiles);
  const getVideoTranscription = new GetVideoTranscriptionUseCase(videos, transcriptions);
  const getVideoSummary = new GetVideoSummaryUseCase(videos, summaries);
  const streamVideo = new StreamVideoUseCase(videos, videoFiles);
  const getPreferences = new GetMyPreferencesUseCase(preferenceQueries);
  const updateLibraryViewMode = new UpdateLibraryViewModeUseCase(preferences);
  const getHelloHandler = new GetHelloHandler(getHello);
  const getHealthHandler = new GetHealthHandler(getHealth);
  const registerHandler = new RegisterHandler(registerUser, sessionCookie);
  const loginHandler = new LoginHandler(loginUser, sessionCookie);
  const logoutHandler = new LogoutHandler(logoutUser, sessionCookie);
  const getSessionHandler = new GetSessionHandler(getCurrentSession, sessionCookie);
  const authMiddleware = new SessionAuthMiddleware(getCurrentSession, sessionCookie);
  const adminOnlyMiddleware = new AdminOnlyMiddleware(authMiddleware);
  const uploadVideoHandler = new UploadVideoHandler(uploadVideo);
  const listMyVideosHandler = new ListMyVideosHandler(listMyVideos);
  const listNotificationFeedHandler = new ListNotificationFeedHandler(listNotificationFeed);
  const listMyTagsHandler = new ListMyTagsHandler(listMyTags);
  const createTagHandler = new CreateTagHandler(createTag);
  const renameTagHandler = new RenameTagHandler(renameTag);
  const deleteTagHandler = new DeleteTagHandler(deleteTag);
  const setVideoTagsHandler = new SetVideoTagsHandler(setVideoTags);
  const getAdminMetricsHandler = new GetAdminMetricsHandler(getAdminMetrics);
  const listAdminUsersHandler = new ListAdminUsersHandler(listAdminUsers);
  const suspendUserHandler = new SuspendUserHandler(suspendUser);
  const reactivateUserHandler = new ReactivateUserHandler(reactivateUser);
  const deleteUserHandler = new DeleteUserHandler(deleteUser);
  const getProcessingStatusHandler = new GetProcessingStatusHandler(getProcessingStatus);
  const retryFailedVideoHandler = new RetryFailedVideoHandler(retryFailedVideo);
  const updateVideoHandler = new UpdateVideoHandler(
    renameVideo,
    updateVideoDescription,
    assignVideoToFolder,
  );
  const deleteVideoHandler = new DeleteVideoHandler(deleteVideo);
  const listFoldersHandler = new ListFoldersHandler(listFolders);
  const createFolderHandler = new CreateFolderHandler(createFolder);
  const renameFolderHandler = new RenameFolderHandler(renameFolder);
  const deleteFolderHandler = new DeleteFolderHandler(deleteFolder);
  const getThumbnailHandler = new GetThumbnailHandler(getVideoThumbnail);
  const streamVideoHandler = new StreamVideoHandler(streamVideo);
  const getTranscriptionHandler = new GetTranscriptionHandler(getVideoTranscription);
  const getSummaryHandler = new GetSummaryHandler(getVideoSummary);
  const getPreferencesHandler = new GetPreferencesHandler(getPreferences);
  const updateLibraryViewModeHandler = new UpdateLibraryViewModeHandler(updateLibraryViewMode);
  const logger = new PipelineLogger();
  const workers = buildWorkers({
    concurrency: config.workerConcurrency,
    leaseTtlSeconds: config.leaseTtlSeconds,
    pollIntervalMs: config.retryPollIntervalSeconds * 1000,
    claimNext,
    validateStage,
    transcribeStage,
    summarizeStage,
    videos,
    logger,
  });
  const pool = new PipelineWorkerPool(workers);
  const scheduler = new RetryScheduler(videos, clock, config.retryPollIntervalSeconds * 1000);

  const baseRoutes = buildHttpRoutes({
    getHelloHandler,
    getHealthHandler,
    registerHandler,
    loginHandler,
    logoutHandler,
    getSessionHandler,
    authMiddleware,
    getThumbnailHandler,
    streamVideoHandler,
    uploadVideoHandler,
    listMyVideosHandler,
    getTranscriptionHandler,
    getSummaryHandler,
    listNotificationFeedHandler,
    getProcessingStatusHandler,
    retryFailedVideoHandler,
    updateVideoHandler,
    deleteVideoHandler,
    getPreferencesHandler,
    updateLibraryViewModeHandler,
    maxVideoBytes: config.maxVideoBytes,
    adminOnlyMiddleware,
    getAdminMetricsHandler,
    listAdminUsersHandler,
    suspendUserHandler,
    reactivateUserHandler,
    deleteUserHandler,
    listMyTagsHandler,
    createTagHandler,
    renameTagHandler,
    deleteTagHandler,
    setVideoTagsHandler,
    listFoldersHandler,
    createFolderHandler,
    renameFolderHandler,
    deleteFolderHandler,
  });
  const routes =
    config.pipelineTestEndpoints && manualClock
      ? [...baseRoutes, ...buildPipelineTestRoutes({ clock: manualClock, pool })]
      : baseRoutes;
  const app = buildFastifyServer({ routes, logger: { level: config.logLevel } });

  if (fakeAudio && fakeTranscriber && fakeSummarizer) {
    await armPipelineFakes(
      { audio: fakeAudio, transcriber: fakeTranscriber, summarizer: fakeSummarizer },
      pipelineFixturePathsFromRoot(config.pipelineFixturesRoot),
    );
  }

  app.addHook("onReady", () => {
    pool.start();
    scheduler.start();
    return Promise.resolve();
  });
  app.addHook("onClose", async () => {
    await pool.stop();
    await scheduler.stop();
    await prisma.$disconnect();
  });
  return app;
}

type WorkerWiring = {
  concurrency: number;
  leaseTtlSeconds: number;
  pollIntervalMs: number;
  claimNext: ClaimNextProcessableVideoUseCase;
  validateStage: RunValidateStageUseCase;
  transcribeStage: RunTranscribeStageUseCase;
  summarizeStage: RunSummarizeStageUseCase;
  videos: PrismaVideoRepository;
  logger: PipelineLogger;
};

function buildWorkers(input: WorkerWiring): PipelineWorker[] {
  if (input.concurrency <= 0) return [];
  return Array.from({ length: input.concurrency }, (_, index) =>
    new PipelineWorker(
      {
        workerId: `worker-${index + 1}`,
        leaseTtlSeconds: input.leaseTtlSeconds,
        pollIntervalMs: input.pollIntervalMs,
      },
      input.claimNext,
      input.validateStage,
      input.transcribeStage,
      input.summarizeStage,
      input.videos,
      input.logger,
    ),
  );
}

function parseFolderOverride(
  raw: string | undefined,
): ((videoId: string) => string | null) | undefined {
  if (!raw || raw.trim() === "") return undefined;
  const map = new Map<string, string>();
  for (const segment of raw.split(";")) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const [videoId, folderId] = trimmed.split("=");
    if (!videoId || !folderId) continue;
    map.set(videoId.trim(), folderId.trim());
  }
  if (map.size === 0) return undefined;
  return (videoId: string) => map.get(videoId) ?? null;
}

async function start(): Promise<void> {
  const app = await bootstrap();
  await app.listen({ port: config.port, host: "0.0.0.0" });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await start();
}
