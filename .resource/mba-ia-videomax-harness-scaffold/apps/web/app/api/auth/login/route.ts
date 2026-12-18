import { NextResponse, type NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/proxy";

export async function POST(request: NextRequest): Promise<Response> {
  const payload = (await request.json()) as { email?: unknown; password?: unknown };
  if (typeof payload.email !== "string" || typeof payload.password !== "string") {
    return NextResponse.json(
      { code: "invalid_input", message: "Invalid input. Expected email and password." },
      { status: 400 },
    );
  }
  return proxyToBackend(request, "POST", "/api/auth/login", {
    body: JSON.stringify({ email: payload.email, password: payload.password }),
    forwardSetCookie: true,
  });
}
