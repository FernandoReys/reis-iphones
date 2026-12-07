"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { lookupCep, quoteShipping, type CepInfo, type ShippingQuote } from "@/features/checkout/shipping";
import type { ActionResult } from "@/types/actions";
import { buildCartView } from "./server";
import { computeTotals } from "./totals";
import type { CartItemView, CartLine } from "./types";

const linesSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
  .max(20);

function parseLines(lines: unknown): CartLine[] {
  const parsed = linesSchema.safeParse(lines);
  return parsed.success ? parsed.data : [];
}

export async function getCartView(lines: CartLine[]): Promise<CartItemView[]> {
  return buildCartView(parseLines(lines));
}

export async function previewCoupon(
  code: string,
  lines: CartLine[],
): Promise<ActionResult<{ code: string; discountCents: number }>> {
  const clean = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/).safeParse(code);
  if (!clean.success) return { ok: false, error: "Digite um código de cupom válido." };
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: "Cupons ficam disponíveis quando a loja estiver conectada ao banco de dados." };
  }
  const items = await buildCartView(parseLines(lines));
  const { subtotalCents } = computeTotals(items);
  const { data, error } = await createServiceClient()
    .rpc("evaluate_coupon", { p_code: clean.data, p_subtotal_cents: subtotalCents })
    .single<{ coupon_id: string | null; code: string | null; discount_cents: number; error: string | null }>();
  if (error || !data) return { ok: false, error: "Não foi possível validar o cupom agora." };
  if (data.error || !data.code) return { ok: false, error: data.error ?? "Cupom inválido." };
  return { ok: true, data: { code: data.code, discountCents: data.discount_cents } };
}

export async function getShippingQuote(
  cep: string,
  lines: CartLine[],
): Promise<ActionResult<{ address: CepInfo; quote: ShippingQuote }>> {
  const address = await lookupCep(cep);
  if (!address) return { ok: false, error: "CEP não encontrado. Confira os números." };
  const items = await buildCartView(parseLines(lines));
  const { subtotalCents } = computeTotals(items);
  return { ok: true, data: { address, quote: quoteShipping(address.state, subtotalCents) } };
}

/** Carrinho salvo na conta: permite continuar a compra em outro aparelho. */
export async function loadServerCart(): Promise<CartLine[] | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("carts")
    .select("cart_items(variant_id, quantity)")
    .eq("user_id", user.id)
    .maybeSingle<{ cart_items: { variant_id: string; quantity: number }[] }>();
  return (data?.cart_items ?? []).map((i) => ({ variantId: i.variant_id, quantity: i.quantity }));
}

export async function saveServerCart(lines: CartLine[]): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const parsed = parseLines(lines);
  const supabase = await createClient();
  const { data: cart } = await supabase
    .from("carts")
    .upsert({ user_id: user.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
    .select("id")
    .single();
  if (!cart) return;
  await supabase.from("cart_items").delete().eq("cart_id", cart.id);
  if (parsed.length) {
    await supabase
      .from("cart_items")
      .insert(parsed.map((l) => ({ cart_id: cart.id, variant_id: l.variantId, quantity: l.quantity })));
  }
}
