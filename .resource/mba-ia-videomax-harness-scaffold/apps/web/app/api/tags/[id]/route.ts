import { proxyToBackend } from "@/lib/proxy";

type TagParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: TagParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "PATCH", `/api/tags/${id}`);
}

export async function DELETE(request: Request, context: TagParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "DELETE", `/api/tags/${id}`);
}
