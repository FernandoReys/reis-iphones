import "server-only";
import { getCatalog } from "@/features/catalog/queries";
import { effectivePrice } from "@/features/catalog/pricing";
import { conditionLabel } from "@/lib/labels";
import { formatStorage } from "@/utils/format";
import type { CartItemView, CartLine } from "./types";
import { MAX_QTY_PER_ITEM } from "./types";
import { normalizeLines } from "./totals";

/** Monta o carrinho com preços e estoques atuais do servidor (nunca confia no navegador). */
export async function buildCartView(lines: CartLine[]): Promise<CartItemView[]> {
  const normalized = normalizeLines(lines, MAX_QTY_PER_ITEM).slice(0, 20);
  if (!normalized.length) return [];
  const catalog = await getCatalog();
  const index = new Map(
    catalog.flatMap((p) => p.variants.map((v) => [v.id, { product: p, variant: v }] as const)),
  );

  return normalized.flatMap(({ variantId, quantity }) => {
    const hit = index.get(variantId);
    if (!hit) return [];
    const { product, variant } = hit;
    const image =
      product.images.find((i) => i.color_name === variant.color_name) ?? product.images[0] ?? null;
    return [
      {
        variantId,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        artStyle: product.art_style,
        imageUrl: image?.url ?? null,
        colorName: variant.color_name,
        colorHex: variant.color_hex,
        storageGb: variant.storage_gb,
        condition: variant.condition,
        label: `${variant.color_name} · ${formatStorage(variant.storage_gb)} · ${conditionLabel[variant.condition]}`,
        unitPriceCents: effectivePrice(variant),
        originalPriceCents: variant.price_cents,
        quantity: Math.min(quantity, Math.max(variant.stock, 0)) || quantity,
        stock: variant.stock,
        available: variant.is_active && variant.stock > 0,
      },
    ];
  });
}
