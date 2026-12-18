import { getBackendBaseUrl } from "@/lib/backend";

const METHODS_WITH_BODY: ReadonlySet<string> = new Set(["POST", "PATCH", "PUT"]);

type ProxyOptions = {
  body?: BodyInit;
  forwardSetCookie?: boolean;
};

export async function proxyToBackend(
  request: Request,
  method: string,
  path: string,
  options: ProxyOptions = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  const cookie = request.headers.get("cookie");
  if (cookie) headers.cookie = cookie;

  const init: RequestInit = { method, cache: "no-store", headers };
  if (METHODS_WITH_BODY.has(method)) {
    headers["content-type"] = request.headers.get("content-type") ?? "application/json";
    init.body = options.body !== undefined ? options.body : await request.text();
  } else if (options.body !== undefined) {
    headers["content-type"] = "application/json";
    init.body = options.body;
  }

  const upstream = await fetch(`${getBackendBaseUrl()}${path}`, init);
  const body = await upstream.text();
  const proxied = new Response(body || null, { status: upstream.status });

  const contentType = upstream.headers.get("content-type");
  if (contentType) proxied.headers.set("Content-Type", contentType);
  else if (body) proxied.headers.set("Content-Type", "application/json");

  if (options.forwardSetCookie) {
    const setCookie = upstream.headers.get("set-cookie");
    if (setCookie) proxied.headers.set("Set-Cookie", setCookie);
  }
  return proxied;
}
