import { proxyToBackend } from "@/lib/proxy";

type VideoParams = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: VideoParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "POST", `/api/videos/${id}/retry`);
}
