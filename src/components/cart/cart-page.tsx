"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { ArrowRight, ShoppingBag, Tag, Truck, X } from "lucide-react";
import { useCartView } from "@/hooks/use-cart-view";
import { couponStorage } from "@/features/cart/cart-store";
import { getShippingQuote, previewCoupon } from "@/features/cart/actions";
import { computeTotals } from "@/features/cart/totals";
import { CartLineItem } from "./cart-line";
import { OrderSummary } from "./summary";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { formatCep, formatPrice } from "@/utils/format";

export function CartPage() {
  const { items, loading, lines, setQuantity, remove } = useCartView();
  const [coupon, setCoupon] = useState<{ code: string; discountCents: number } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [cep, setCep] = useState("");
  const [shipping, setShipping] = useState<{ text: string; cents: number | null } | null>(null);
  const [pendingCoupon, startCoupon] = useTransition();
  const [pendingShip, startShip] = useTransition();

  const totals = computeTotals(items ?? [], coupon?.discountCents ?? 0, 0);
  const blocked = (items ?? []).some((i) => !i.available || i.quantity > i.stock);

  // Recalcula o cupom quando o carrinho muda (o desconto depende do subtotal).
  const linesKey = JSON.stringify(lines);
  useEffect(() => {
    const saved = couponStorage.get();
    if (!saved || !lines.length) return;
    previewCoupon(saved, lines).then((r) => {
      if (r.ok) setCoupon(r.data);
      else {
        setCoupon(null);
        couponStorage.set("");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey]);

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    startCoupon(async () => {
      const r = await previewCoupon(couponInput, lines);
      if (r.ok) {
        setCoupon(r.data);
        couponStorage.set(r.data.code);
        setCouponInput("");
      } else setCouponError(r.error);
    });
  };

  const quote = (e: React.FormEvent) => {
    e.preventDefault();
    startShip(async () => {
      const r = await getShippingQuote(cep, lines);
      if (!r.ok) return setShipping({ text: r.error, cents: null });
      const { quote, address } = r.data;
      setShipping(
        quote.available
          ? { text: `${address.city}/${address.state}: ${quote.cents ? formatPrice(quote.cents) : "grátis"} · ${quote.days}`, cents: quote.cents }
          : { text: quote.message ?? "Entrega indisponível.", cents: null },
      );
    });
  };

  if (loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]" aria-busy>
        <div className="h-64 animate-pulse rounded-3xl bg-white" />
        <div className="h-64 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (!items?.length) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title="Seu carrinho está vazio"
        description="Escolha um iPhone e reserve com pagamento na loja."
        action={<ButtonLink href="/produtos">Ver iPhones</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
      <Card className="p-5 sm:p-7">
        <ul className="divide-y divide-line [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
          {items.map((item) => (
            <CartLineItem
              key={item.variantId}
              item={item}
              onQuantity={(q) => setQuantity(item.variantId, q)}
              onRemove={() => remove(item.variantId)}
            />
          ))}
        </ul>
      </Card>

      <div className="space-y-4 lg:sticky lg:top-32 lg:self-start">
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Resumo</h2>

          {coupon ? (
            <div className="flex items-center justify-between rounded-2xl bg-success-soft px-4 py-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-success"><Tag className="size-4" /> {coupon.code} aplicado</span>
              <button aria-label="Remover cupom" onClick={() => { setCoupon(null); couponStorage.set(""); }} className="text-muted hover:text-ink"><X className="size-4" /></button>
            </div>
          ) : (
            <form onSubmit={applyCoupon} className="space-y-2">
              <label htmlFor="coupon" className="text-sm font-medium">Cupom de desconto</label>
              <div className="flex gap-2">
                <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="CÓDIGO" maxLength={30} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm uppercase focus:border-brand focus:outline-none" />
                <Button type="submit" variant="dark" loading={pendingCoupon} disabled={!couponInput.trim()}>Aplicar</Button>
              </div>
              {couponError && <p className="text-sm text-danger" role="alert">{couponError}</p>}
            </form>
          )}

          <form onSubmit={quote} className="space-y-2">
            <label htmlFor="cep" className="flex items-center gap-2 text-sm font-medium"><Truck className="size-4" /> Calcular entrega</label>
            <div className="flex gap-2">
              <input id="cep" inputMode="numeric" autoComplete="postal-code" value={formatCep(cep)} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm focus:border-brand focus:outline-none" />
              <Button type="submit" variant="outline" loading={pendingShip} disabled={cep.replace(/\D/g, "").length !== 8}>Calcular</Button>
            </div>
            <p className="text-sm text-muted">{shipping?.text ?? "Retirada na loja é sempre grátis."}</p>
          </form>

          <OrderSummary
            totals={totals}
            couponCode={coupon?.code}
            shippingLabel={shipping?.cents != null ? `${formatPrice(shipping.cents)} (entrega)` : "Grátis na retirada"}
          />

          <ButtonLink href="/checkout" size="lg" className="w-full" aria-disabled={blocked} onClick={(e) => blocked && e.preventDefault()}>
            Continuar para a reserva <ArrowRight className="size-4" />
          </ButtonLink>
          {blocked && <p className="text-sm text-danger">Ajuste os itens indisponíveis para continuar.</p>}
          <p className="text-center text-xs text-muted">Nada é cobrado agora. O pagamento é feito presencialmente.</p>
        </Card>
        <Link href="/produtos" className="block text-center text-sm font-medium text-brand">Continuar comprando</Link>
      </div>
    </div>
  );
}
