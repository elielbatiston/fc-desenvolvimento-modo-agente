import { z } from "zod";
import { UnauthenticatedError } from "@/domain/_shared/errors";
import { RangeNotSatisfiableError } from "@/domain/video/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { StreamVideoUseCase } from "@/usecase/video/stream-video.usecase";

const paramsSchema = z.object({ id: z.string().uuid() });

type ParsedRange = { start: number; end: number };

export class StreamVideoHandler {
  constructor(private readonly streamVideo: StreamVideoUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();
    const params = paramsSchema.parse(req.params);
    const stream = await this.streamVideo.execute({ actorId: user.id, videoId: params.id });
    const rangeHeader = headerValue(req.headers["range"]);
    if (!rangeHeader) {
      return buildFullResponse(stream);
    }
    const range = parseRange(rangeHeader, stream.totalSize);
    return buildPartialResponse(stream, range);
  }
}

import type { Readable } from "node:stream";

type StreamDescriptor = {
  totalSize: number;
  contentType: string;
  openRange(start: number, end: number): Readable;
};

function buildFullResponse(stream: StreamDescriptor): HttpResponse {
  return {
    status: 200,
    body: stream.openRange(0, stream.totalSize - 1),
    headers: {
      "accept-ranges": "bytes",
      "content-type": stream.contentType,
      "content-length": String(stream.totalSize),
    },
  };
}

function buildPartialResponse(stream: StreamDescriptor, range: ParsedRange): HttpResponse {
  return {
    status: 206,
    body: stream.openRange(range.start, range.end),
    headers: {
      "accept-ranges": "bytes",
      "content-type": stream.contentType,
      "content-range": `bytes ${range.start}-${range.end}/${stream.totalSize}`,
      "content-length": String(range.end - range.start + 1),
    },
  };
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseRange(raw: string, totalSize: number): ParsedRange {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(raw.trim());
  if (!match) throw new RangeNotSatisfiableError(raw);
  const startRaw = match[1];
  const endRaw = match[2];
  if (!startRaw && !endRaw) throw new RangeNotSatisfiableError(raw);
  const start = startRaw ? Number(startRaw) : Math.max(0, totalSize - Number(endRaw));
  const end = endRaw ? Number(endRaw) : totalSize - 1;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    start >= totalSize ||
    end >= totalSize
  ) {
    throw new RangeNotSatisfiableError(raw);
  }
  return { start, end };
}
