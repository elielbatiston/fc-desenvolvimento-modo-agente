import { proxyToBackend } from "@/lib/proxy";

type TranscriptionParams = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: TranscriptionParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "GET", `/api/videos/${id}/transcription`);
}
