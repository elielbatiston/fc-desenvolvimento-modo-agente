import { cookies } from "next/headers";
import { getBackendBaseUrl } from "@/lib/backend";

export type CurrentSession =
  | {
      authenticated: true;
      user: {
        id: string;
        name: string;
        email: string;
        isAdmin: boolean;
      };
    }
  | {
      authenticated: false;
    };

export async function getCurrentSession(): Promise<CurrentSession> {
  const cookieStore = await cookies();
  const response = await fetch(`${getBackendBaseUrl()}/api/auth/session`, {
    cache: "no-store",
    headers: { cookie: cookieStore.toString() },
  });

  if (!response.ok) return { authenticated: false };

  const body = await response.json() as unknown;
  if (!isCurrentSession(body)) return { authenticated: false };
  return body;
}

function isCurrentSession(value: unknown): value is CurrentSession {
  if (!value || typeof value !== "object") return false;
  const session = value as { authenticated?: unknown; user?: unknown };
  if (session.authenticated === false) return true;
  if (session.authenticated !== true || !session.user || typeof session.user !== "object") {
    return false;
  }

  const user = session.user as Record<string, unknown>;
  return (
    typeof user["id"] === "string" &&
    typeof user["name"] === "string" &&
    typeof user["email"] === "string" &&
    typeof user["isAdmin"] === "boolean"
  );
}
