import { describe, expect, it } from "vitest";
import { VideoSummary } from "@/domain/video-summary/video-summary.entity";
import { Video } from "@/domain/video/video.entity";
import { InMemoryVideoSummaryRepository } from "@/infra/repository/video-summary/video-summary.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { GetVideoSummaryUseCase } from "@/usecase/video/get-video-summary.usecase";
import type { HttpRequest } from "@/infra/http/types";
import { GetSummaryHandler } from "./get-summary.handler";

describe("GetSummaryHandler", () => {
  it("requires_authenticated_session", async () => {
    const harness = makeHarness();
    const req: HttpRequest = makeRequest({ id: harness.video.id });
    await expect(harness.handler.handle(req)).rejects.toMatchObject({ status: 401 });
  });

  it("returns_summary_payload_for_ready_video", async () => {
    const harness = makeHarness();
    harness.video.beginStage("transcribe");
    harness.video.recordTranscription("en");
    harness.video.beginStage("summarize");
    harness.video.markReady();
    await harness.videos.save(harness.video);
    const summary = VideoSummary.create({
      videoId: harness.video.id,
      overview: "An overview paragraph for the test.",
      keyTopics: ["Topic 1", "Topic 2", "Topic 3"],
    });
    await harness.summaries.replaceForVideo(summary);

    const req: HttpRequest = makeRequest({ id: harness.video.id, authenticated: true });
    const response = await harness.handler.handle(req);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "ready",
      stage: null,
      overview: "An overview paragraph for the test.",
      keyTopics: ["Topic 1", "Topic 2", "Topic 3"],
      failureReason: null,
    });
  });

  it("returns_processing_payload_for_still_processing_video", async () => {
    const harness = makeHarness();
    harness.video.beginStage("transcribe");
    harness.video.recordTranscription("en");
    harness.video.beginStage("summarize");
    await harness.videos.save(harness.video);

    const req: HttpRequest = makeRequest({ id: harness.video.id, authenticated: true });
    const response = await harness.handler.handle(req);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "summarizing",
      stage: "summarize",
      overview: null,
      keyTopics: [],
      failureReason: null,
    });
  });

  it("rejects_other_users_video_with_404", async () => {
    const harness = makeHarness();
    const foreign = Video.create({
      userId: "other-user",
      originalFilename: "foreign.mp4",
      fileSizeBytes: 1024,
      containerFormat: "mp4",
      storagePath: "/storage/foreign.mp4",
    });
    await harness.videos.save(foreign);

    const req: HttpRequest = makeRequest({ id: foreign.id, authenticated: true });
    await expect(harness.handler.handle(req)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects_invalid_uuid_with_zod_error", async () => {
    const harness = makeHarness();
    const req: HttpRequest = makeRequest({ id: "not-a-uuid", authenticated: true });
    await expect(harness.handler.handle(req)).rejects.toThrow();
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
  const summaries = new InMemoryVideoSummaryRepository();
  const useCase = new GetVideoSummaryUseCase(videos, summaries);
  const handler = new GetSummaryHandler(useCase);
  return { video, videos, summaries, handler };
}

function makeRequest(input: { id: string; authenticated?: boolean }): HttpRequest {
  const req: HttpRequest = {
    method: "GET",
    path: `/api/videos/${input.id}/summary`,
    params: { id: input.id },
    query: {},
    body: undefined,
    headers: {},
  };
  if (input.authenticated) req.user = { id: "user-1", isAdmin: false };
  return req;
}
