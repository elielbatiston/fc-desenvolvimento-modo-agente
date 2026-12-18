import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentSession } from "@/lib/session";

export default async function RegisterPage() {
  const session = await getCurrentSession();
  if (session.authenticated) redirect("/app");

  return (
    <AuthShell
      eyebrow="Your videos, transcribed and searchable."
      footerNote="Password >= 8 chars / 1 letter + 1 number"
      switchHref="/login"
      switchLabel="Sign in"
      switchText="Have an account?"
      title="Create your library"
      subtitle="Free forever. Unlimited videos."
    >
      <RegisterForm />
    </AuthShell>
  );
}
