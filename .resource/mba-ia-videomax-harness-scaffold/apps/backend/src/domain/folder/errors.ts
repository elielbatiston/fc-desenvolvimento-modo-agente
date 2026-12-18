import { AppError } from "@/domain/_shared/errors";

export class InvalidFolderNameError extends AppError {
  readonly code = "invalid_folder_name";
  readonly status = 400;

  constructor(value: string) {
    super(
      `Invalid folder name "${value}". Expected 1 to 80 non-empty characters after trimming.`,
    );
  }
}

export class DuplicateFolderNameError extends AppError {
  readonly code = "duplicate_folder_name";
  readonly status = 409;

  constructor(value: string) {
    super(`Folder name "${value}" already exists for this user.`);
  }
}

export class FolderNotFoundError extends AppError {
  readonly code = "folder_not_found";
  readonly status = 404;

  constructor(value: string) {
    super(`Folder "${value}" was not found. Expected an existing folder owned by the authenticated user.`);
  }
}
