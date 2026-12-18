-- Extend the videos table with pipeline queue / lease columns
ALTER TABLE "videos"
  ADD COLUMN "current_stage" VARCHAR(20) DEFAULT 'validate',
  ADD COLUMN "current_attempt" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "next_attempt_at" TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN "lease_owner" VARCHAR(64),
  ADD COLUMN "lease_expires_at" TIMESTAMPTZ,
  ADD COLUMN "detected_language" VARCHAR(8);

ALTER TABLE "videos"
  ADD CONSTRAINT "ck_videos_current_stage" CHECK ("current_stage" IN ('validate', 'transcribe', 'summarize', 'done')),
  ADD CONSTRAINT "ck_videos_current_attempt_range" CHECK ("current_attempt" >= 0 AND "current_attempt" <= 3),
  ADD CONSTRAINT "ck_videos_lease_pair" CHECK (
    ("lease_owner" IS NULL AND "lease_expires_at" IS NULL)
    OR ("lease_owner" IS NOT NULL AND "lease_expires_at" IS NOT NULL)
  );

CREATE INDEX "ix_videos_pipeline_pickup" ON "videos" ("next_attempt_at", "current_stage", "status");
CREATE INDEX "ix_videos_lease_owner" ON "videos" ("lease_owner");

-- Transcriptions
CREATE TABLE "transcriptions" (
  "id" UUID NOT NULL,
  "video_id" UUID NOT NULL,
  "detected_language" VARCHAR(8),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "pk_transcriptions" PRIMARY KEY ("id"),
  CONSTRAINT "fk_transcriptions_video" FOREIGN KEY ("video_id") REFERENCES "videos"("id") ON DELETE CASCADE
);
CREATE UNIQUE INDEX "ux_transcriptions_video" ON "transcriptions" ("video_id");

-- Transcription segments
CREATE TABLE "transcription_segments" (
  "id" UUID NOT NULL,
  "transcription_id" UUID NOT NULL,
  "segment_index" INTEGER NOT NULL,
  "start_seconds" NUMERIC(12, 3) NOT NULL,
  "end_seconds" NUMERIC(12, 3) NOT NULL,
  "text" TEXT NOT NULL,
  CONSTRAINT "pk_segments" PRIMARY KEY ("id"),
  CONSTRAINT "fk_segments_tx" FOREIGN KEY ("transcription_id") REFERENCES "transcriptions"("id") ON DELETE CASCADE,
  CONSTRAINT "ck_segments_range" CHECK ("start_seconds" >= 0 AND "end_seconds" >= "start_seconds"),
  CONSTRAINT "ck_segments_text_nonempty" CHECK (length(trim("text")) > 0)
);
CREATE INDEX "ix_segments_tx_index" ON "transcription_segments" ("transcription_id", "segment_index");
CREATE UNIQUE INDEX "ux_segments_tx_index" ON "transcription_segments" ("transcription_id", "segment_index");

-- Video summaries
CREATE TABLE "video_summaries" (
  "id" UUID NOT NULL,
  "video_id" UUID NOT NULL,
  "overview" TEXT NOT NULL,
  "key_topics" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "pk_summaries" PRIMARY KEY ("id"),
  CONSTRAINT "fk_summaries_video" FOREIGN KEY ("video_id") REFERENCES "videos"("id") ON DELETE CASCADE,
  CONSTRAINT "ck_summaries_overview_nonempty" CHECK (length(trim("overview")) > 0)
);
CREATE UNIQUE INDEX "ux_summaries_video" ON "video_summaries" ("video_id");

-- Processing attempts
CREATE TABLE "processing_attempts" (
  "id" UUID NOT NULL,
  "video_id" UUID NOT NULL,
  "stage" VARCHAR(20) NOT NULL,
  "attempt_number" INTEGER NOT NULL,
  "outcome" VARCHAR(16) NOT NULL,
  "failure_reason" TEXT,
  "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "ended_at" TIMESTAMPTZ,
  CONSTRAINT "pk_attempts" PRIMARY KEY ("id"),
  CONSTRAINT "fk_attempts_video" FOREIGN KEY ("video_id") REFERENCES "videos"("id") ON DELETE CASCADE,
  CONSTRAINT "ck_attempts_outcome" CHECK ("outcome" IN ('succeeded', 'failed', 'transient_failed')),
  CONSTRAINT "ck_attempts_stage" CHECK ("stage" IN ('validate', 'transcribe', 'summarize')),
  CONSTRAINT "ck_attempts_number_range" CHECK ("attempt_number" >= 1 AND "attempt_number" <= 3)
);
CREATE INDEX "ix_attempts_video_stage" ON "processing_attempts" ("video_id", "stage", "started_at");
