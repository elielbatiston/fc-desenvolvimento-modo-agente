import { describe, expect, it } from "vitest";
import { Video } from "./video.entity";

describe("Video", () => {
  it("creates_validating_video_after_successful_upload", () => {
    const video = makeVideo();

    expect(video.status).toBe("validating");
    expect(video.title).toBe("Sample");
    expect(video.description).toBe("");
    expect(video.currentStage).toBe("validate");
    expect(video.currentAttempt).toBe(0);
  });

  it("marks_failed_when_duration_exceeds_limit", () => {
    const video = makeVideo();

    video.markFailed("Videos must be at most 2 hours long");

    expect(video.status).toBe("failed");
    expect(video.failureReason).toBe("Videos must be at most 2 hours long");
  });

  it("keeps_placeholder_when_thumbnail_fails", () => {
    const video = makeVideo();

    video.keepPlaceholderThumbnail();

    expect(video.thumbnailState).toBe("placeholder");
    expect(video.thumbnailPath).toBeNull();
  });

  it("begin_stage_advances_status", () => {
    const video = makeVideo();
    const at = new Date("2026-05-02T20:00:00Z");
    video.beginStage("transcribe", at);
    expect(video.status).toBe("transcribing");
    expect(video.currentStage).toBe("transcribe");
    expect(video.currentAttempt).toBe(0);
  });

  it("record_attempt_failure_increments_counter", () => {
    const video = makeVideo();
    video.beginStage("transcribe");
    video.recordAttemptFailure("Whisper timeout");
    expect(video.currentAttempt).toBe(1);
    expect(video.failureReason).toBe("Whisper timeout");
  });

  it("schedule_retry_sets_next_attempt_at", () => {
    const video = makeVideo();
    const when = new Date("2026-05-02T20:01:00Z");
    video.scheduleRetry(when);
    expect(video.nextAttemptAt).toEqual(when);
    expect(video.failureReason).toBeNull();
  });

  it("mark_ready_only_after_summarize", () => {
    const video = makeVideo();
    video.beginStage("transcribe");
    video.beginStage("summarize");
    video.markReady();
    expect(video.status).toBe("ready");
    expect(video.currentStage).toBe("done");
  });

  it("reset_for_user_retry_clears_failure_and_attempts", () => {
    const video = makeVideo();
    video.beginStage("transcribe");
    video.recordAttemptFailure("err");
    video.recordAttemptFailure("err");
    video.recordAttemptFailure("err");
    video.markStageFinallyFailed("Transcription service unavailable");
    expect(video.status).toBe("failed");

    video.resetForUserRetry();
    expect(video.status).toBe("transcribing");
    expect(video.currentStage).toBe("transcribe");
    expect(video.currentAttempt).toBe(0);
    expect(video.failureReason).toBeNull();
  });

  it("claim_and_release_lease", () => {
    const video = makeVideo();
    const expiresAt = new Date("2026-05-02T20:10:00Z");
    video.claim("worker-1", expiresAt);
    expect(video.leaseOwner).toBe("worker-1");
    expect(video.leaseExpiresAt).toEqual(expiresAt);

    video.releaseLease();
    expect(video.leaseOwner).toBeNull();
    expect(video.leaseExpiresAt).toBeNull();
  });

  it("renames_video_with_valid_title", () => {
    const video = makeVideo();
    const changedAt = new Date("2026-05-02T12:00:00.000Z");

    video.rename("Updated Title", changedAt);

    expect(video.title).toBe("Updated Title");
    expect(video.updatedAt).toBe(changedAt);
  });

  it("rejects_rename_to_empty_title", () => {
    const video = makeVideo();

    expect(() => video.rename("   ")).toThrow(/Invalid video title/);
  });

  it("updates_description", () => {
    const video = makeVideo();

    video.updateDescription("  Useful notes.  ");

    expect(video.description).toBe("Useful notes.");
  });

  it("resets_failed_video_to_validating", () => {
    const video = makeVideo();
    video.markFailed("Transcription service unavailable");

    video.resetToValidating();

    expect(video.status).toBe("validating");
    expect(video.failureReason).toBeNull();
  });

  it("rejects_reset_when_video_is_not_failed", () => {
    const video = makeVideo();

    expect(() => video.resetToValidating()).toThrow(/Expected failed status/);
  });

  it("assigns_video_to_folder_id", () => {
    const video = makeVideo();

    video.assignToFolder("770e8400-e29b-41d4-a716-446655440010");

    expect(video.folderId).toBe("770e8400-e29b-41d4-a716-446655440010");
  });

  it("unfiles_video_when_folder_id_is_null", () => {
    const video = makeVideo();
    video.assignToFolder("770e8400-e29b-41d4-a716-446655440010");

    video.assignToFolder(null);

    expect(video.folderId).toBeNull();
  });
});

function makeVideo(): Video {
  return Video.create({
    userId: "user-1",
    originalFilename: "Sample.mp4",
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: "/tmp/sample.mp4",
  });
}
