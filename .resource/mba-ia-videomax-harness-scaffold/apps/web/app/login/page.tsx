import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentSession } from "@/lib/session";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session.authenticated) redirect("/app");

  return (
    <AuthShell
      eyebrow="Your videos, transcribed and searchable."
      footerNote="Secure cookie / 30 day session"
      switchHref="/register"
      switchLabel="Create one"
      switchText="No account?"
      title="Welcome back"
      subtitle="Sign in to open your library."
    >
      <LoginForm />
    </AuthShell>
  );
}
