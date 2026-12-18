import { z } from "zod";
import { InvalidLibraryViewModeError } from "./errors";

export type LibraryViewModeValue = "grid" | "list";

const libraryViewModeSchema = z.enum(["grid", "list"]);

export class LibraryViewMode {
  private constructor(private readonly rawValue: LibraryViewModeValue) {}

  static create(value: string): LibraryViewMode {
    const parsed = libraryViewModeSchema.safeParse(value);
    if (!parsed.success) throw new InvalidLibraryViewModeError(value);
    return new LibraryViewMode(parsed.data);
  }

  static default(): LibraryViewMode {
    return new LibraryViewMode("grid");
  }

  get value(): LibraryViewModeValue {
    return this.rawValue;
  }
}
