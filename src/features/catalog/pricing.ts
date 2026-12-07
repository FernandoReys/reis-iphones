import type { Product, ProductVariant } from "@/types/catalog";
import { storeConfig } from "@/config/store";

export function effectivePrice(v: Pick<ProductVariant, "price_cents" | "promo_price_cents">) {
  return v.promo_price_cents ?? v.price_cents;
}

export function activeVariants(product: Pick<Product, "variants">) {
  return product.variants.filter((v) => v.is_active);
}

export function isInStock(product: Pick<Product, "variants">) {
  return activeVariants(product).some((v) => v.stock > 0);
}

/** Variação de menor preço (com estoque, se houver) para exibir no card. */
export function cheapestVariant(product: Pick<Product, "variants">): ProductVariant | null {
  const variants = activeVariants(product);
  if (!variants.length) return null;
  const pool = variants.some((v) => v.stock > 0) ? variants.filter((v) => v.stock > 0) : variants;
  return pool.reduce((best, v) => (effectivePrice(v) < effectivePrice(best) ? v : best));
}

export function minPrice(product: Pick<Product, "variants">) {
  const v = cheapestVariant(product);
  return v ? effectivePrice(v) : null;
}

export function discountPercent(v: Pick<ProductVariant, "price_cents" | "promo_price_cents">) {
  if (!v.promo_price_cents) return 0;
  return Math.round((1 - v.promo_price_cents / v.price_cents) * 100);
}

/** Maior número de parcelas sem juros respeitando a parcela mínima. */
export function installmentPlan(
  totalCents: number,
  cfg: { interestFree: number; minInstallmentCents: number } = storeConfig.installments,
) {
  const byMinimum = Math.max(1, Math.floor(totalCents / cfg.minInstallmentCents));
  const count = Math.max(1, Math.min(cfg.interestFree, byMinimum));
  return { count, valueCents: Math.ceil(totalCents / count) };
}
