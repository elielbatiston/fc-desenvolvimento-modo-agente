import { proxyToBackend } from "@/lib/proxy";

type VideoTagsParams = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: VideoTagsParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "PUT", `/api/videos/${id}/tags`);
}
