import { proxyToBackend } from "@/lib/proxy";

export async function POST(request: Request): Promise<Response> {
  return proxyToBackend(request, "POST", "/api/auth/logout", { forwardSetCookie: true });
}
