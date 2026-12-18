import { proxyToBackend } from "@/lib/proxy";

type VideoParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: VideoParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "PATCH", `/api/videos/${id}`);
}

export async function DELETE(request: Request, context: VideoParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "DELETE", `/api/videos/${id}`);
}
