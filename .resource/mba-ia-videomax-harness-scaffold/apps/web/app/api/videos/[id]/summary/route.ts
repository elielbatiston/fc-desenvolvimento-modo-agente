import { proxyToBackend } from "@/lib/proxy";

type SummaryParams = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: SummaryParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "GET", `/api/videos/${id}/summary`);
}
