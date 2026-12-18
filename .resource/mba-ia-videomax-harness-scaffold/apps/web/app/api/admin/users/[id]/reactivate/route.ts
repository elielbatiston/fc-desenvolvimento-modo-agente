import { proxyToBackend } from "@/lib/proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(
    request,
    "POST",
    `/api/admin/users/${encodeURIComponent(id)}/reactivate`,
  );
}
