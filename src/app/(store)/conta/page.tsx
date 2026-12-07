import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/account/profile-form";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const user = await requireUser("/conta");
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name, phone, cpf").eq("id", user.id).maybeSingle();
  const { senha } = await searchParams;
  return (
    <Card className="p-5 sm:p-8">
      <h2 className="mb-6 text-xl font-semibold">Dados pessoais</h2>
      {senha === "ok" && <Alert tone="success" className="mb-6">Senha alterada com sucesso.</Alert>}
      <ProfileForm email={user.email} defaults={{ fullName: profile?.full_name ?? "", phone: profile?.phone ?? "", cpf: profile?.cpf ?? "" }} />
    </Card>
  );
}
