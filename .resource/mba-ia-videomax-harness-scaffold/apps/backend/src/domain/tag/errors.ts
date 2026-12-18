import { AppError } from "@/domain/_shared/errors";

export const TAG_NAME_PATTERN_DESCRIPTION =
  "lowercase letters, digits, and internal hyphens only (1-40 chars, no leading/trailing hyphen)";

export class InvalidTagNameError extends AppError {
  readonly code = "invalid_tag_name";
  readonly status = 400;

  constructor(value: string) {
    super(
      `Invalid tag name "${value}". Expected ${TAG_NAME_PATTERN_DESCRIPTION}.`,
    );
  }
}

export class TagNotFoundError extends AppError {
  readonly code = "tag_not_found";
  readonly status = 404;

  constructor(value: string) {
    super(`Tag "${value}" was not found. Expected an existing tag owned by the authenticated user.`);
  }
}

export class TagAlreadyExistsError extends AppError {
  readonly code = "tag_already_exists";
  readonly status = 409;

  constructor(value: string) {
    super(`Tag "${value}" already exists for this user. Expected a unique tag name.`);
  }
}

export class TooManyVideoTagsError extends AppError {
  readonly code = "too_many_video_tags";
  readonly status = 422;

  constructor(count: number) {
    super(
      `Resolved tag set has ${count} entries. Expected at most 20 tags per video.`,
    );
  }
}
