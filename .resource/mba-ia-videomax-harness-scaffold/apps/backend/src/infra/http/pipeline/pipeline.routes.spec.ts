import { describe, expect, it } from "vitest";
import { Video } from "@/domain/video/video.entity";
import type { Clock } from "@/domain/video/clock.gateway";
import { GetVideoProcessingStatusUseCase } from "@/usecase/pipeline/get-video-processing-status.usecase";
import { RetryFailedVideoUseCase } from "@/usecase/pipeline/retry-failed-video.usecase";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryProcessingStatusQueries } from "@/infra/queries/processing-status/processing-status.in-memory-queries";
import { buildFastifyServer } from "@/infra/http/fastify-server";
import { buildHttpRoutes } from "@/infra/http/index";
import type { SessionCookieConfig } from "@/infra/http/cookies";
import type { GetCurrentSessionUseCase } from "@/usecase/auth/get-current-session.usecase";
import { SessionAuthMiddleware } from "@/infra/http/middleware/auth";
import { GetHelloHandler } from "@/infra/http/hello/get-hello.handler";
import { GetHelloUseCase } from "@/usecase/hello/get-hello.usecase";
import { GetHealthHandler } from "@/infra/http/health/get-health.handler";
import { GetHealthUseCase } from "@/usecase/health/get-health.usecase";
import type { DatabaseHealthGateway } from "@/domain/health/database-health.gateway";
import { GetProcessingStatusHandler } from "./get-processing-status.handler";
import { RetryFailedVideoHandler } from "./retry-failed-video.handler";

const COOKIE: SessionCookieConfig = {
  name: "session_token",
  maxAgeSeconds: 30 * 24 * 60 * 60,
  secure: false,
};

describe("pipeline HTTP routes", () => {
  it("status_returns_current_stage_attempt_and_schedule", async () => {
    const harness = makeHarness();
    const video = harness.video;
    video.beginStage("transcribe");
    video.recordAttemptFailure("err");

    const response = await harness.app.inject({
      method: "GET",
      url: `/api/videos/${video.id}/processing-status`,
      headers: { cookie: "session_token=valid" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "transcribing",
      stage: "transcribe",
      attempt: 1,
    });
  });

  it("status_requires_authenticated_session", async () => {
    const harness = makeHarness();
    const response = await harness.app.inject({
      method: "GET",
      url: `/api/videos/${harness.video.id}/processing-status`,
    });
    expect(response.statusCode).toBe(401);
  });

  it("status_rejects_other_users_video_with_404", async () => {
    const harness = makeHarness();
    const otherVideo = Video.create({
      userId: "other-user",
      originalFilename: "Other.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/other.mp4",
    });
    await harness.videos.save(otherVideo);

    const response = await harness.app.inject({
      method: "GET",
      url: `/api/videos/${otherVideo.id}/processing-status`,
      headers: { cookie: "session_token=valid" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "video_not_found" });
  });

  it("retry_succeeds_for_failed_video", async () => {
    const harness = makeHarness();
    const video = harness.video;
    video.beginStage("transcribe");
    video.recordAttemptFailure("e");
    video.recordAttemptFailure("e");
    video.recordAttemptFailure("e");
    video.markStageFinallyFailed("Transcription service unavailable");
    await harness.videos.save(video);

    const response = await harness.app.inject({
      method: "POST",
      url: `/api/videos/${video.id}/retry`,
      headers: { cookie: "session_token=valid" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "transcribing",
      stage: "transcribe",
      attempt: 0,
      failureReason: null,
    });
  });

  it("retry_rejects_non_failed_video_with_409", async () => {
    const harness = makeHarness();

    const response = await harness.app.inject({
      method: "POST",
      url: `/api/videos/${harness.video.id}/retry`,
      headers: { cookie: "session_token=valid" },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "video_not_failed" });
  });

  it("retry_requires_authenticated_session", async () => {
    const harness = makeHarness();
    const response = await harness.app.inject({
      method: "POST",
      url: `/api/videos/${harness.video.id}/retry`,
    });
    expect(response.statusCode).toBe(401);
  });

  it("retry_rejects_other_users_video_with_404", async () => {
    const harness = makeHarness();
    const otherVideo = Video.create({
      userId: "other-user",
      originalFilename: "Other.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/other.mp4",
    });
    await harness.videos.save(otherVideo);

    const response = await harness.app.inject({
      method: "POST",
      url: `/api/videos/${otherVideo.id}/retry`,
      headers: { cookie: "session_token=valid" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "video_not_found" });
  });
});

function makeHarness() {
  const video = Video.create({
    userId: "user-1",
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/storage/sample.mp4",
  });
  const videos = new InMemoryVideoRepository([video]);
  const queries = new InMemoryProcessingStatusQueries(videos);
  const clock: Clock = { now: () => new Date("2026-05-02T20:00:00Z") };
  const getStatus = new GetVideoProcessingStatusUseCase(queries);
  const retryUseCase = new RetryFailedVideoUseCase(videos, clock);
  const getProcessingStatusHandler = new GetProcessingStatusHandler(getStatus);
  const retryFailedVideoHandler = new RetryFailedVideoHandler(retryUseCase);
  const fakeSession = new FakeGetCurrentSession();
  const authMiddleware = new SessionAuthMiddleware(fakeSession as unknown as GetCurrentSessionUseCase, COOKIE);

  const app = buildFastifyServer({
    logger: { level: "error" },
    routes: buildHttpRoutes({
      getHelloHandler: new GetHelloHandler(new GetHelloUseCase()),
      getHealthHandler: new GetHealthHandler(new GetHealthUseCase(new FakeDatabaseHealthGateway())),
      registerHandler: { handle: () => Promise.resolve({ status: 501, body: {} }) } as any,
      loginHandler: { handle: () => Promise.resolve({ status: 501, body: {} }) } as any,
      logoutHandler: { handle: () => Promise.resolve({ status: 501, body: {} }) } as any,
      getSessionHandler: { handle: () => Promise.resolve({ status: 501, body: {} }) } as any,
      authMiddleware,
      getProcessingStatusHandler,
      retryFailedVideoHandler,
    }),
  });
  return { app, videos, video };
}

class FakeGetCurrentSession {
  execute(input: { sessionToken?: string }): Promise<{ authenticated: boolean; user?: { id: string; isAdmin: boolean } }> {
    if (input.sessionToken === "valid") {
      return Promise.resolve({ authenticated: true, user: { id: "user-1", isAdmin: false } });
    }
    return Promise.resolve({ authenticated: false });
  }
}

class FakeDatabaseHealthGateway implements DatabaseHealthGateway {
  check(): Promise<"ok"> {
    return Promise.resolve("ok");
  }
}
