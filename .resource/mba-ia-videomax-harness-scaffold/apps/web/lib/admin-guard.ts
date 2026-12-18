import { notFound } from "next/navigation";
import { getCurrentSession, type CurrentSession } from "@/lib/session";

export type AuthenticatedAdmin = Extract<CurrentSession, { authenticated: true }>["user"];

export async function requireAdminSession(): Promise<AuthenticatedAdmin> {
  const session = await getCurrentSession();
  if (!session.authenticated || !session.user.isAdmin) notFound();
  return session.user;
}
