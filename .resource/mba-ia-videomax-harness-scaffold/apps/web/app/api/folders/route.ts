import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  return proxyToBackend(request, "GET", "/api/folders");
}

export async function POST(request: Request): Promise<Response> {
  return proxyToBackend(request, "POST", "/api/folders");
}
