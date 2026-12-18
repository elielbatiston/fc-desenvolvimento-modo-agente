import { describe, expect, it } from "vitest";
import { VideoNotFoundError } from "@/domain/video/errors";
import type {
  ProcessingStatusQueries,
  ProcessingStatusReadModel,
} from "@/domain/video/processing-status.queries";
import { GetVideoProcessingStatusUseCase } from "./get-video-processing-status.usecase";

describe("GetVideoProcessingStatusUseCase", () => {
  it("returns_current_stage_attempt_and_schedule", async () => {
    const queries = new FakeQueries({
      videoId: "11111111-1111-4111-8111-111111111111",
      userId: "user-1",
      status: "transcribing",
      stage: "transcribe",
      attempt: 1,
      nextAttemptAt: "2026-05-02T20:01:00.000Z",
      failureReason: null,
      detectedLanguage: null,
    });
    const useCase = new GetVideoProcessingStatusUseCase(queries);

    const out = await useCase.execute({ actorId: "user-1", videoId: "11111111-1111-4111-8111-111111111111" });

    expect(out.status).toBe("transcribing");
    expect(out.stage).toBe("transcribe");
    expect(out.attempt).toBe(1);
    expect(out.nextAttemptAt).toBe("2026-05-02T20:01:00.000Z");
  });

  it("returns_null_stage_when_ready", async () => {
    const queries = new FakeQueries({
      videoId: "11111111-1111-4111-8111-111111111111",
      userId: "user-1",
      status: "ready",
      stage: null,
      attempt: 0,
      nextAttemptAt: null,
      failureReason: null,
      detectedLanguage: "en",
    });
    const useCase = new GetVideoProcessingStatusUseCase(queries);

    const out = await useCase.execute({ actorId: "user-1", videoId: "11111111-1111-4111-8111-111111111111" });

    expect(out.status).toBe("ready");
    expect(out.stage).toBeNull();
    expect(out.attempt).toBe(0);
    expect(out.nextAttemptAt).toBeNull();
    expect(out.detectedLanguage).toBe("en");
  });

  it("rejects_for_other_users_video_with_not_found", async () => {
    const queries = new FakeQueries({
      videoId: "11111111-1111-4111-8111-111111111111",
      userId: "user-1",
      status: "transcribing",
      stage: "transcribe",
      attempt: 0,
      nextAttemptAt: null,
      failureReason: null,
      detectedLanguage: null,
    });
    const useCase = new GetVideoProcessingStatusUseCase(queries);

    await expect(
      useCase.execute({ actorId: "other-user", videoId: "11111111-1111-4111-8111-111111111111" }),
    ).rejects.toThrow(VideoNotFoundError);
  });
});

class FakeQueries implements ProcessingStatusQueries {
  constructor(private readonly stored: ProcessingStatusReadModel) {}

  findByVideoId(videoId: string): Promise<ProcessingStatusReadModel | null> {
    return Promise.resolve(this.stored.videoId === videoId ? this.stored : null);
  }
}
