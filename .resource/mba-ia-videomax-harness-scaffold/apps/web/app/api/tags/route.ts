import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  return proxyToBackend(request, "GET", "/api/tags");
}

export async function POST(request: Request): Promise<Response> {
  return proxyToBackend(request, "POST", "/api/tags");
}
