CREATE TABLE "user_preferences" (
  "user_id" UUID NOT NULL,
  "library_view_mode" VARCHAR(8) NOT NULL DEFAULT 'grid',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "pk_user_preferences" PRIMARY KEY ("user_id"),
  CONSTRAINT "fk_user_preferences_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ck_user_preferences_view_mode" CHECK ("library_view_mode" IN ('grid', 'list'))
);
