import { proxyToBackend } from "@/lib/proxy";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyToBackend(request, "GET", `/api/videos/${id}/processing-status`);
}
