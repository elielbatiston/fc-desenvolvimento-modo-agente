import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  return proxyToBackend(request, "GET", "/api/videos/notifications");
}
