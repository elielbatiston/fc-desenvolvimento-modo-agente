export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type HttpRequest = {
  method: HttpMethod;
  path: string;
  params: Record<string, string>;
  query: Record<string, string | string[] | undefined>;
  body: unknown;
  headers: Record<string, string | string[] | undefined>;
  user?: { id: string; isAdmin: boolean };
  file?: HttpUploadedFile;
};

export type HttpResponse = {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
};

export type HttpUploadedFile = {
  fieldName: string;
  filename: string;
  mimetype: string;
  content: AsyncIterable<Uint8Array>;
  reportedSizeBytes: number | null;
};

export type HttpRoute = {
  method: HttpMethod;
  path: string;
  handler: { handle(req: HttpRequest): Promise<HttpResponse> };
  auth?: { resolve(req: HttpRequest): Promise<{ id: string; isAdmin: boolean } | undefined> };
  multipart?: boolean;
  maxBodyBytes?: number;
};
