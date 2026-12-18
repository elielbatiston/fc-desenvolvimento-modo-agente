CREATE TABLE "folders" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "pk_folders" PRIMARY KEY ("id"),
  CONSTRAINT "fk_folders_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ck_folders_name_length" CHECK (char_length(btrim("name")) BETWEEN 1 AND 80)
);

CREATE INDEX "ix_folders_user_id" ON "folders" ("user_id");
CREATE UNIQUE INDEX "ux_folders_user_name_lower" ON "folders" ("user_id", lower("name"));

ALTER TABLE "videos"
  ADD COLUMN "folder_id" UUID NULL;

ALTER TABLE "videos"
  ADD CONSTRAINT "fk_videos_folder" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ix_videos_user_folder_uploaded_at" ON "videos" ("user_id", "folder_id", "uploaded_at");
