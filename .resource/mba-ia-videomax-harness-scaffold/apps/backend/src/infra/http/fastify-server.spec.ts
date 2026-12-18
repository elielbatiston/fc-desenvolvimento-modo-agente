import { describe, expect, it } from "vitest";
import { buildFastifyServer } from "./fastify-server";
import type { HttpRoute } from "./types";

describe("buildFastifyServer", () => {
  it("serves registered routes", async () => {
    const app = buildFastifyServer({
      logger: { level: "error" },
      routes: [route("GET", "/api/hello", { message: "Hello World" })],
    });

    const response = await app.inject({ method: "GET", url: "/api/hello" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: "Hello World" });
  });

  it("returns 404 for missing routes", async () => {
    const app = buildFastifyServer({ logger: { level: "error" }, routes: [] });

    const response = await app.inject({ method: "GET", url: "/missing" });

    expect(response.statusCode).toBe(404);
  });

  it("rejects_oversized_upload_from_content_length_before_multipart_parse", async () => {
    const app = buildFastifyServer({
      logger: { level: "error" },
      routes: [{ ...route("POST", "/api/videos/upload", {}), multipart: true, maxBodyBytes: 10 }],
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/videos/upload",
      headers: {
        "content-length": "11",
        "content-type": "multipart/form-data; boundary=upload",
      },
      payload: "",
    });

    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({
      code: "video_file_too_large",
      message: "Files must be at most 2GB",
    });
  });

  it("does_not_truncate_multipart_files_above_fastify_default_body_limit", async () => {
    const body = Buffer.alloc(1_200_000, "v");
    const payload = multipartPayload("upload", body);
    const app = buildFastifyServer({
      logger: { level: "error" },
      routes: [
        {
          method: "POST",
          path: "/api/videos/upload",
          multipart: true,
          maxBodyBytes: 2_000_000,
          handler: {
            handle: async (request) => ({
              status: 200,
              body: {
                filename: request.file?.filename,
                bytes: request.file ? await countBytes(request.file.content) : 0,
              },
            }),
          },
        },
      ],
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/videos/upload",
      headers: {
        "content-type": "multipart/form-data; boundary=upload",
      },
      payload,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ filename: "large.mov", bytes: body.byteLength });
  });
});

function route(method: "GET" | "POST", path: string, body: unknown): HttpRoute {
  return {
    method,
    path,
    handler: { handle: () => Promise.resolve({ status: 200, body }) },
  };
}

function multipartPayload(boundary: string, file: Buffer): Buffer {
  return Buffer.concat([
    Buffer.from(
      [
        `--${boundary}`,
        'Content-Disposition: form-data; name="file"; filename="large.mov"',
        "Content-Type: video/quicktime",
        "",
        "",
      ].join("\r\n"),
    ),
    file,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
}

async function countBytes(content: AsyncIterable<Uint8Array>): Promise<number> {
  let total = 0;
  for await (const chunk of content) total += chunk.byteLength;
  return total;
}
