import { NextResponse, type NextRequest } from "next/server";
import { validateRegisterPayload, type RegisterPayload } from "@/lib/auth-api";
import { proxyToBackend } from "@/lib/proxy";

export async function POST(request: NextRequest): Promise<Response> {
  const payload = (await request.json()) as RegisterPayload;
  const fieldErrors = validateRegisterPayload(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { code: "invalid_input", message: "Check the highlighted fields.", fieldErrors },
      { status: 400 },
    );
  }
  return proxyToBackend(request, "POST", "/api/auth/register", {
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      password: payload.password,
    }),
    forwardSetCookie: true,
  });
}
