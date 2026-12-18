CREATE TABLE "tags" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "name" VARCHAR(40) NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "pk_tags" PRIMARY KEY ("id"),
  CONSTRAINT "fk_tags_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "ck_tags_name_format" CHECK ("name" ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$')
);

CREATE UNIQUE INDEX "ux_tags_user_name" ON "tags" ("user_id", "name");
CREATE INDEX "ix_tags_user" ON "tags" ("user_id");

CREATE TABLE "video_tags" (
  "video_id" UUID NOT NULL,
  "tag_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "pk_video_tags" PRIMARY KEY ("video_id", "tag_id"),
  CONSTRAINT "fk_video_tags_video" FOREIGN KEY ("video_id") REFERENCES "videos"("id") ON DELETE CASCADE,
  CONSTRAINT "fk_video_tags_tag" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE
);

CREATE INDEX "ix_video_tags_tag" ON "video_tags" ("tag_id");
