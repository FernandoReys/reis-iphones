import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { storeConfig } from "@/config/store";
import { isMercadoPagoEnabled } from "@/features/payments/mercadopago";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { EmptyState } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import type { Address } from "@/types/order";
import { formatPhone } from "@/utils/format";

// Depende da sessão do usuário: sempre renderizado no servidor a cada acesso.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Finalizar reserva", robots: { index: false } };

export default async function CheckoutPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="container-page pt-12">
        <EmptyState
          title="Checkout indisponível no modo demonstração"
          description="Configure o Supabase (veja o README) para que os clientes possam criar conta e reservar."
          action={<ButtonLink href="/carrinho" variant="outline">Voltar ao carrinho</ButtonLink>}
        />
      </div>
    );
  }

  const user = await requireUser("/checkout");
  const supabase = await createClient();
  const [{ data: profile }, { data: addresses }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at"),
  ]);

  return (
    <div className="container-page pt-8 sm:pt-12">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">Finalizar reserva</h1>
      <p className="mb-8 text-muted">Separamos o aparelho para você. O pagamento é presencial.</p>
      <CheckoutForm
        email={user.email}
        defaults={{ name: profile?.full_name ?? user.fullName, phone: profile?.phone ? formatPhone(profile.phone) : "" }}
        addresses={(addresses ?? []) as Address[]}
        onlinePayments={storeConfig.onlinePaymentsEnabled && isMercadoPagoEnabled()}
        storeAddress={storeConfig.address}
      />
    </div>
  );
}
