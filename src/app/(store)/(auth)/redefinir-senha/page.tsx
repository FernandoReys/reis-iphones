import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/auth-shell";
import { ResetForm } from "@/components/account/auth-forms";
import { getCurrentUser } from "@/lib/auth";

// Depende da sessão do usuário: sempre renderizado no servidor a cada acesso.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Nova senha", robots: { index: false } };

export default async function ResetPage() {
  // O link do e-mail cria uma sessão temporária em /auth/confirm antes de chegar aqui.
  const user = await getCurrentUser();
  if (!user) redirect("/recuperar-senha");
  return (
    <AuthShell title="Criar nova senha" subtitle={user.email}>
      <ResetForm />
    </AuthShell>
  );
}
