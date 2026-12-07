import type { Totals } from "@/features/cart/totals";
import { installmentPlan } from "@/features/catalog/pricing";
import { formatPrice } from "@/utils/format";

export function OrderSummary({
  totals,
  shippingLabel,
  couponCode,
  children,
}: {
  totals: Totals;
  shippingLabel?: string;
  couponCode?: string | null;
  children?: React.ReactNode;
}) {
  const plan = installmentPlan(totals.totalCents);
  return (
    <div className="space-y-3 text-[15px]">
      <Row label="Subtotal" value={formatPrice(totals.subtotalCents)} />
      {totals.discountCents > 0 && (
        <Row label={`Desconto${couponCode ? ` (${couponCode})` : ""}`} value={`- ${formatPrice(totals.discountCents)}`} className="text-success" />
      )}
      <Row label="Frete" value={shippingLabel ?? (totals.shippingCents ? formatPrice(totals.shippingCents) : "Grátis")} />
      {children}
      <div className="flex items-end justify-between border-t border-line pt-4">
        <span className="font-medium">Total</span>
        <div className="text-right">
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{formatPrice(totals.totalCents)}</p>
          {plan.count > 1 && (
            <p className="text-xs text-muted">ou {plan.count}x de {formatPrice(plan.valueCents)} sem juros no cartão (na loja)</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between gap-4 ${className ?? ""}`}>
      <span className="text-muted">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
