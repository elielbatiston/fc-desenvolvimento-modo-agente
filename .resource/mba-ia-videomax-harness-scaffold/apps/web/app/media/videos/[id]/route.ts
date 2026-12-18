import { getBackendBaseUrl } from "@/lib/backend";

type StreamParams = {
  params: Promise<{ id: string }>;
};

const FORWARD_RESPONSE_HEADERS = [
  "accept-ranges",
  "content-range",
  "content-type",
  "content-length",
  "cache-control",
];

export async function GET(request: Request, context: StreamParams): Promise<Response> {
  const { id } = await context.params;
  const requestHeaders: Record<string, string> = {
    cookie: request.headers.get("cookie") ?? "",
  };
  const range = request.headers.get("range");
  if (range) requestHeaders["range"] = range;

  const upstream = await fetch(`${getBackendBaseUrl()}/media/videos/${id}`, {
    cache: "no-store",
    headers: requestHeaders,
  });

  const responseHeaders = new Headers();
  for (const header of FORWARD_RESPONSE_HEADERS) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }
  if (!responseHeaders.has("cache-control")) {
    responseHeaders.set("cache-control", "private, max-age=0");
  }

  return new Response(upstream.body, {
    headers: responseHeaders,
    status: upstream.status,
  });
}
