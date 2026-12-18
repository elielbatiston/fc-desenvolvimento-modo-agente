import { describe, expect, it } from "vitest";
import { Transcription } from "@/domain/transcription/transcription.entity";
import { Video } from "@/domain/video/video.entity";
import { InMemoryTranscriptionRepository } from "@/infra/repository/transcription/transcription.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { GetVideoTranscriptionUseCase } from "@/usecase/video/get-video-transcription.usecase";
import type { HttpRequest } from "@/infra/http/types";
import { GetTranscriptionHandler } from "./get-transcription.handler";

describe("GetTranscriptionHandler", () => {
  it("requires_authenticated_session", async () => {
    const harness = makeHarness();
    const req: HttpRequest = makeRequest({ id: harness.video.id });
    await expect(harness.handler.handle(req)).rejects.toMatchObject({ status: 401 });
  });

  it("returns_transcription_payload_for_ready_video", async () => {
    const harness = makeHarness();
    const tx = Transcription.create({
      videoId: harness.video.id,
      detectedLanguage: "en",
      segments: [
        { startSeconds: 0, endSeconds: 1, text: "hi" },
        { startSeconds: 1, endSeconds: 2, text: "there" },
      ],
    });
    await harness.transcriptions.replaceForVideo(tx);
    harness.video.beginStage("transcribe");
    harness.video.recordTranscription("en");
    harness.video.beginStage("summarize");
    harness.video.markReady();
    await harness.videos.save(harness.video);

    const req: HttpRequest = makeRequest({ id: harness.video.id, authenticated: true });
    const response = await harness.handler.handle(req);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "ready",
      stage: null,
      detectedLanguage: "en",
      segments: [
        { index: 0, startSeconds: 0, endSeconds: 1, text: "hi" },
        { index: 1, startSeconds: 1, endSeconds: 2, text: "there" },
      ],
    });
  });

  it("returns_processing_payload_for_still_processing_video", async () => {
    const harness = makeHarness();
    harness.video.beginStage("transcribe");
    await harness.videos.save(harness.video);

    const req: HttpRequest = makeRequest({ id: harness.video.id, authenticated: true });
    const response = await harness.handler.handle(req);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "transcribing",
      stage: "transcribe",
      detectedLanguage: null,
      segments: [],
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
  const transcriptions = new InMemoryTranscriptionRepository();
  const useCase = new GetVideoTranscriptionUseCase(videos, transcriptions);
  const handler = new GetTranscriptionHandler(useCase);
  return { video, videos, transcriptions, handler };
}

function makeRequest(input: { id: string; authenticated?: boolean }): HttpRequest {
  const req: HttpRequest = {
    method: "GET",
    path: `/api/videos/${input.id}/transcription`,
    params: { id: input.id },
    query: {},
    body: undefined,
    headers: {},
  };
  if (input.authenticated) req.user = { id: "user-1", isAdmin: false };
  return req;
}
