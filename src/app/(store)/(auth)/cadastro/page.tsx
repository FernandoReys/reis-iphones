import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/account/auth-shell";
import { SignUpForm } from "@/components/account/auth-forms";
import { safeNext } from "@/utils/safe-redirect";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <AuthShell
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      footer={<>Já tem conta? <Link href={`/entrar?next=${encodeURIComponent(next)}`} className="font-medium text-brand">Entrar</Link></>}
    >
      <SignUpForm next={next} />
    </AuthShell>
  );
}
