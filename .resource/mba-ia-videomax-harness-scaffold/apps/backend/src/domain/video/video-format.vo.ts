import { z } from "zod";
import { UnsupportedVideoFormatError } from "./errors";

export const ACCEPTED_VIDEO_FORMATS = ["mp4", "mov", "mkv", "webm", "avi"] as const;

export type VideoFormatValue = (typeof ACCEPTED_VIDEO_FORMATS)[number];

const formatSchema = z.enum(ACCEPTED_VIDEO_FORMATS);

export class VideoFormat {
  private constructor(private readonly rawValue: VideoFormatValue) {}

  static create(value: string): VideoFormat {
    const normalized = normalizeFormat(value);
    const parsed = formatSchema.safeParse(normalized);
    if (!parsed.success) throw new UnsupportedVideoFormatError(value);
    return new VideoFormat(parsed.data);
  }

  static fromFilename(filename: string): VideoFormat {
    const extension = filename.includes(".") ? filename.split(".").pop() : filename;
    return VideoFormat.create(extension ?? filename);
  }

  get value(): VideoFormatValue {
    return this.rawValue;
  }
}

function normalizeFormat(value: string): string {
  return value.trim().replace(/^\./, "").toLowerCase();
}
