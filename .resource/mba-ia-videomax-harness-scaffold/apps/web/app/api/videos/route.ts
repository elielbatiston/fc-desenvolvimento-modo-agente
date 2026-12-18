import { proxyToBackend } from "@/lib/proxy";

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const params = new URLSearchParams();
  for (const param of ["sort", "folderId", "tags"] as const) {
    const value = incoming.searchParams.get(param);
    if (value !== null) params.set(param, value);
  }
  const query = params.toString();
  return proxyToBackend(request, "GET", `/api/videos${query ? `?${query}` : ""}`);
}
