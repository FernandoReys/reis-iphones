export interface Totals {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}

export function computeTotals(
  items: { unitPriceCents: number; quantity: number; available?: boolean }[],
  discountCents = 0,
  shippingCents = 0,
): Totals {
  const subtotalCents = items
    .filter((i) => i.available !== false)
    .reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  const discount = Math.min(Math.max(0, discountCents), subtotalCents);
  const shipping = Math.max(0, shippingCents);
  return {
    subtotalCents,
    discountCents: discount,
    shippingCents: shipping,
    totalCents: subtotalCents - discount + shipping,
  };
}

/** Normaliza linhas vindas do navegador: soma repetidas, limita quantidades. */
export function normalizeLines(lines: { variantId: string; quantity: number }[], max = 10) {
  const map = new Map<string, number>();
  for (const l of lines) {
    if (!l || typeof l.variantId !== "string" || !Number.isFinite(l.quantity)) continue;
    map.set(l.variantId, Math.min(max, (map.get(l.variantId) ?? 0) + Math.max(0, Math.floor(l.quantity))));
  }
  return [...map].filter(([, q]) => q > 0).map(([variantId, quantity]) => ({ variantId, quantity }));
}
