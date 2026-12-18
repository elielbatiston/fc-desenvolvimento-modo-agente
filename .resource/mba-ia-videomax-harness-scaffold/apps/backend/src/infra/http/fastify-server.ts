import Fastify, {
  type ConnectionError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import type { Socket } from "node:net";
import multipart from "@fastify/multipart";
import { InvalidInputError } from "@/domain/_shared/errors";
import { VideoFileTooLargeError } from "@/domain/video/errors";
import { toHttpResponse } from "./error-handler";
import type { HttpRequest, HttpRoute, HttpUploadedFile } from "./types";

type BuildFastifyServerInput = {
  routes: HttpRoute[];
  logger: { level: "debug" | "info" | "warn" | "error" };
};

export function buildFastifyServer(input: BuildFastifyServerInput): FastifyInstance {
  const app = Fastify({
    logger: input.logger,
    clientErrorHandler: createClientErrorHandler(input.routes),
  });
  void app.register(multipart);
  registerErrorHandler(app);
  registerRoutes(app, input.routes);
  return app;
}

function registerRoutes(app: FastifyInstance, routes: HttpRoute[]): void {
  for (const route of routes) {
    app.route({
      method: route.method,
      url: route.path,
      handler: async (request, reply) => handleRoute(route, request, reply),
    });
  }
}

function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "request failed");
    const response = toHttpResponse(error);
    void reply.status(response.status).send(response.body);
  });
}

async function handleRoute(
  route: HttpRoute,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> {
  const httpRequest = await toHttpRequest(route, request);
  const user = route.auth ? await route.auth.resolve(httpRequest) : undefined;
  if (user) httpRequest.user = user;
  const response = await route.handler.handle(httpRequest);
  void reply.status(response.status);
  setHeaders(reply, response.headers);
  if (isReadableStream(response.body)) {
    return reply.send(response.body);
  }
  return response.body ?? null;
}

function isReadableStream(value: unknown): boolean {
  return (
    !!value &&
    typeof value === "object" &&
    typeof (value as { pipe?: unknown }).pipe === "function" &&
    typeof (value as { on?: unknown }).on === "function"
  );
}

async function toHttpRequest(route: HttpRoute, request: FastifyRequest): Promise<HttpRequest> {
  assertBodySizeWithinLimit(route, request);
  const file = route.multipart ? await parseMultipartFile(route, request) : undefined;
  const httpRequest: HttpRequest = {
    method: route.method,
    path: request.url,
    params: toStringRecord(request.params),
    query: toQueryRecord(request.query),
    body: request.body,
    headers: request.headers,
  };
  if (file) httpRequest.file = file;
  return httpRequest;
}

function assertBodySizeWithinLimit(route: HttpRoute, request: FastifyRequest): void {
  if (!route.maxBodyBytes) return;
  const contentLength = readContentLength(request.headers["content-length"]);
  if (contentLength !== null && contentLength > route.maxBodyBytes) {
    throw new VideoFileTooLargeError();
  }
}

async function parseMultipartFile(
  route: HttpRoute,
  request: FastifyRequest,
): Promise<HttpUploadedFile | undefined> {
  if (!request.isMultipart()) return undefined;
  const file = await request.file({
    limits: { fileSize: multipartFileSizeLimit(route) },
    throwFileSizeLimit: false,
  });
  if (!file) return undefined;
  return {
    fieldName: file.fieldname,
    filename: file.filename,
    mimetype: file.mimetype,
    content: file.file,
    reportedSizeBytes: readContentLength(request.headers["content-length"]),
  };
}

function multipartFileSizeLimit(route: HttpRoute): number {
  if (!route.maxBodyBytes) return Number.MAX_SAFE_INTEGER;
  return route.maxBodyBytes + 1;
}

function readContentLength(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const parsed = Number(raw);
  if (Number.isFinite(parsed)) return parsed;
  throw new InvalidInputError(raw, "numeric content-length header");
}

function toStringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return value as Record<string, string>;
}

function toQueryRecord(value: unknown): Record<string, string | string[] | undefined> {
  if (!value || typeof value !== "object") return {};
  return value as Record<string, string | string[] | undefined>;
}

function setHeaders(reply: FastifyReply, headers: Record<string, string> | undefined): void {
  if (!headers) return;
  for (const [key, value] of Object.entries(headers)) void reply.header(key, value);
}

function createClientErrorHandler(routes: HttpRoute[]): (error: ConnectionError, socket: Socket) => void {
  return (error: ConnectionError, socket: Socket): void => {
    if (!socket.writable) return;
    const oversizedUpload = oversizedUploadResponse(routes, error);
    if (oversizedUpload) {
      socket.end(oversizedUpload);
      return;
    }
    socket.end(jsonHttpResponse(400, { error: "Bad Request", message: "Client Error", statusCode: 400 }));
  };
}

function oversizedUploadResponse(routes: HttpRoute[], error: ConnectionError): string | null {
  const rawPacketData = error.rawPacket?.data;
  if (!rawPacketData) return null;
  const packet = Buffer.from(rawPacketData).toString("utf8");
  const path = packet.match(/^POST\s+(\S+)\s+HTTP\/1\.[01]/)?.[1];
  const route = routes.find((candidate) => candidate.method === "POST" && candidate.path === path);
  if (!route?.maxBodyBytes) return null;
  const contentLength = packet.match(/\r?\ncontent-length:\s*(\d+)/i)?.[1];
  if (!contentLength || Number(contentLength) <= route.maxBodyBytes) return null;
  return jsonHttpResponse(413, { code: "video_file_too_large", message: "Files must be at most 2GB" });
}

function jsonHttpResponse(status: number, body: unknown): string {
  const payload = JSON.stringify(body);
  return [
    `HTTP/1.1 ${status} ${statusText(status)}`,
    "Connection: close",
    "Content-Type: application/json; charset=utf-8",
    `Content-Length: ${Buffer.byteLength(payload)}`,
    "",
    payload,
  ].join("\r\n");
}

function statusText(status: number): string {
  if (status === 413) return "Payload Too Large";
  if (status === 400) return "Bad Request";
  return "Error";
}
