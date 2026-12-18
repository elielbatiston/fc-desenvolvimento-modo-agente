import { NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/backend";

type StreamingRequestInit = RequestInit & {
  duplex: "half";
};

export async function POST(request: Request) {
  const init: StreamingRequestInit = {
    body: request.body,
    duplex: "half",
    headers: {
      cookie: request.headers.get("cookie") ?? "",
      "content-type": request.headers.get("content-type") ?? "multipart/form-data",
    },
    method: "POST",
  };
  const response = await fetch(`${getBackendBaseUrl()}/api/videos/upload`, init);
  const body = await response.text();
  return new NextResponse(body, {
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    status: response.status,
  });
}
