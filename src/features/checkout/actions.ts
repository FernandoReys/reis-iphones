"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { storeConfig } from "@/config/store";
import { buildCartView } from "@/features/cart/server";
import { computeTotals } from "@/features/cart/totals";
import { createPreference, isMercadoPagoEnabled } from "@/features/payments/mercadopago";
import type { ActionResult } from "@/types/actions";
import { checkoutSchema, type CheckoutInput } from "./schema";
import { lookupCep, quoteShipping } from "./shipping";

const linesSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
  .min(1, "Seu carrinho está vazio.")
  .max(20);

const errorMessages: Record<string, string> = {
  P0002: "Um dos produtos ficou indisponível. Revise o carrinho.",
  P0003: "O estoque de um dos produtos mudou. Revise as quantidades no carrinho.",
};

export async function placeOrder(
  input: CheckoutInput,
  rawLines: unknown,
): Promise<ActionResult<{ orderId: string; redirectUrl: string }>> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: "A loja está em modo demonstração. Configure o Supabase para receber reservas." };
  }

  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre novamente para finalizar." };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Revise os campos destacados.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const lines = linesSchema.safeParse(rawLines);
  if (!lines.success) return { ok: false, error: lines.error.issues[0]?.message ?? "Carrinho inválido." };

  const data = parsed.data;
  if (data.paymentMethod === "mercadopago" && !(isMercadoPagoEnabled() && storeConfig.onlinePaymentsEnabled)) {
    return { ok: false, error: "Pagamento online não está disponível. Escolha pagar na loja." };
  }

  // Preços e disponibilidade conferidos no servidor; o banco confere de novo com bloqueio.
  const items = await buildCartView(lines.data);
  if (!items.length || items.some((i) => !i.available || i.quantity > i.stock)) {
    return { ok: false, error: errorMessages.P0003 };
  }

  let shippingCents = 0;
  let address = null as null | Record<string, string | null>;
  if (data.fulfillment === "delivery" && data.address) {
    const cep = await lookupCep(data.address.cep);
    if (!cep) return { ok: false, error: "Não conseguimos validar o CEP. Confira e tente de novo." };
    if (cep.state !== data.address.state) return { ok: false, error: "O estado não confere com o CEP informado." };
    const quote = quoteShipping(cep.state, computeTotals(items).subtotalCents);
    if (!quote.available) return { ok: false, error: quote.message ?? "Entrega indisponível para este CEP." };
    shippingCents = quote.cents;
    address = {
      recipient: data.address.recipient,
      cep: data.address.cep,
      street: data.address.street,
      number: data.address.number,
      complement: data.address.complement || null,
      district: data.address.district,
      city: data.address.city,
      state: data.address.state,
    };
  }

  const service = createServiceClient();
  const { data: result, error } = await service.rpc("create_order", {
    p_user_id: user.id,
    p_items: lines.data.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
    p_coupon_code: data.couponCode || null,
    p_fulfillment: data.fulfillment,
    p_payment_method: data.paymentMethod,
    p_shipping_cents: shippingCents,
    p_customer: { name: data.customerName, email: user.email, phone: data.customerPhone },
    p_address: address,
    p_notes: data.notes || null,
  });

  if (error || !result) {
    if (error?.code === "P0004") return { ok: false, error: error.message };
    console.error("[checkout] create_order", error?.code, error?.message);
    return { ok: false, error: errorMessages[error?.code ?? ""] ?? "Não foi possível criar a reserva. Tente novamente." };
  }

  const order = result as { order_id: string; order_number: number; total_cents: number };

  // Dados de conveniência do cliente (não bloqueiam a reserva se falharem).
  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ full_name: data.customerName, phone: data.customerPhone })
    .eq("id", user.id);
  if (address && data.saveAddress) {
    await supabase.from("addresses").insert({ ...address, user_id: user.id, label: "Entrega" });
  }
  await supabase.from("carts").delete().eq("user_id", user.id);

  let redirectUrl = `/pedido/${order.order_id}`;
  if (data.paymentMethod === "mercadopago") {
    try {
      const pref = await createPreference({
        orderId: order.order_id,
        orderNumber: order.order_number,
        totalCents: order.total_cents,
        payerEmail: user.email,
        siteUrl: storeConfig.url,
      });
      redirectUrl = pref.initPoint;
    } catch (err) {
      console.error("[checkout] mercadopago", err instanceof Error ? err.message : err);
      // A reserva existe; o cliente pode pagar presencialmente.
    }
  }

  return { ok: true, data: { orderId: order.order_id, redirectUrl } };
}
