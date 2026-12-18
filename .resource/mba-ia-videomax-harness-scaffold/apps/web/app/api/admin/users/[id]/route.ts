import { proxyToBackend } from "@/lib/proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  const body = await request.text();
  return proxyToBackend(request, "DELETE", `/api/admin/users/${encodeURIComponent(id)}`, {
    body,
  });
}
