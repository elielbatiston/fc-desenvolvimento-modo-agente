import { NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/backend";

type ThumbnailParams = {
  params: Promise<{ filename: string }>;
};

export async function GET(request: Request, context: ThumbnailParams): Promise<Response> {
  const { filename } = await context.params;
  const response = await fetch(`${getBackendBaseUrl()}/media/thumbnails/${filename}`, {
    cache: "no-store",
    headers: { cookie: request.headers.get("cookie") ?? "" },
  });
  const body = response.ok ? await response.arrayBuffer() : await response.text();
  return new NextResponse(body, {
    headers: {
      "cache-control": response.headers.get("cache-control") ?? "private, max-age=60",
      "content-type": response.headers.get("content-type") ?? "application/json",
    },
    status: response.status,
  });
}
