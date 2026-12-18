import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  return proxyToBackend(request, "GET", `/api/admin/users${url.search}`);
}
