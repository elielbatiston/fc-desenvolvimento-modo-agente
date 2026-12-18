import { AppError } from "@/domain/_shared/errors";

export class InvalidLibraryViewModeError extends AppError {
  readonly code = "invalid_library_view_mode";
  readonly status = 400;

  constructor(value: string) {
    super(`Invalid library view mode "${value}". Expected one of: grid, list.`);
  }
}
