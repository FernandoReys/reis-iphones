import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/account/auth-shell";
import { SignInForm } from "@/components/account/auth-forms";
import { safeNext } from "@/utils/safe-redirect";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <AuthShell
      title="Entrar na sua conta"
      subtitle="Acompanhe reservas e finalize compras."
      footer={<>Ainda não tem conta? <Link href={`/cadastro?next=${encodeURIComponent(next)}`} className="font-medium text-brand">Criar conta</Link></>}
    >
      <SignInForm next={next} linkError={sp.erro === "link"} />
    </AuthShell>
  );
}
