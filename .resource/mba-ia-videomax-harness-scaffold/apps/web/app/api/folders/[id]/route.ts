import { proxyToBackend } from "@/lib/proxy";

type FolderParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: FolderParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "PATCH", `/api/folders/${id}`);
}

export async function DELETE(request: Request, context: FolderParams): Promise<Response> {
  const { id } = await context.params;
  return proxyToBackend(request, "DELETE", `/api/folders/${id}`);
}
