import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  return proxyToBackend(request, "GET", "/api/users/me/preferences");
}

export async function PATCH(request: Request): Promise<Response> {
  return proxyToBackend(request, "PATCH", "/api/users/me/preferences");
}
