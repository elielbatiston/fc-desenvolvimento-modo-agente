CREATE TABLE "videos" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "original_filename" VARCHAR(255) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "file_size_bytes" BIGINT NOT NULL,
  "duration_seconds" NUMERIC(12, 3),
  "container_format" VARCHAR(12) NOT NULL,
  "storage_path" TEXT NOT NULL,
  "thumbnail_path" TEXT,
  "thumbnail_state" VARCHAR(20) NOT NULL DEFAULT 'placeholder',
  "status" VARCHAR(30) NOT NULL DEFAULT 'validating',
  "failure_reason" TEXT,
  "uploaded_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "pk_videos" PRIMARY KEY ("id"),
  CONSTRAINT "fk_videos_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "ck_videos_file_size_positive" CHECK ("file_size_bytes" > 0 AND "file_size_bytes" <= 2147483648),
  CONSTRAINT "ck_videos_duration_limit" CHECK ("duration_seconds" IS NULL OR "duration_seconds" <= 7200),
  CONSTRAINT "ck_videos_format" CHECK ("container_format" IN ('mp4', 'mov', 'mkv', 'webm', 'avi')),
  CONSTRAINT "ck_videos_thumbnail_state" CHECK ("thumbnail_state" IN ('ready', 'placeholder')),
  CONSTRAINT "ck_videos_status" CHECK ("status" IN ('validating', 'transcribing', 'summarizing', 'ready', 'failed')),
  CONSTRAINT "ck_videos_failed_reason" CHECK (("status" = 'failed' AND "failure_reason" IS NOT NULL) OR ("status" <> 'failed'))
);

CREATE INDEX "ix_videos_user_uploaded_at" ON "videos" ("user_id", "uploaded_at" DESC);
CREATE INDEX "ix_videos_user_status" ON "videos" ("user_id", "status");
CREATE INDEX "ix_videos_status" ON "videos" ("status");
