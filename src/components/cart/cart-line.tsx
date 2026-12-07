"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItemView } from "@/features/cart/types";
import { ProductVisual } from "@/components/product/product-visual";
import { formatPrice } from "@/utils/format";
import { cn } from "@/utils/cn";

export function CartLineItem({
  item,
  onQuantity,
  onRemove,
  compact,
}: {
  item: CartItemView;
  onQuantity?: (q: number) => void;
  onRemove?: () => void;
  compact?: boolean;
}) {
  const max = Math.min(10, item.stock);
  return (
    <li className={cn("flex gap-4", !item.available && "opacity-60")}>
      <Link href={`/produtos/${item.productSlug}`} className={cn("relative shrink-0 overflow-hidden rounded-2xl bg-ice", compact ? "size-16" : "size-24 sm:size-28")}>
        <ProductVisual imageUrl={item.imageUrl} alt={item.productName} color={item.colorHex} style={item.artStyle} sizes="112px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/produtos/${item.productSlug}`} className="font-medium text-ink hover:underline">{item.productName}</Link>
            <p className="text-sm text-muted">{item.label}</p>
          </div>
          <p className="shrink-0 text-right font-semibold tabular-nums">
            {formatPrice(item.unitPriceCents * item.quantity)}
            {item.originalPriceCents > item.unitPriceCents && !compact && (
              <span className="block text-xs font-normal text-muted line-through">{formatPrice(item.originalPriceCents * item.quantity)}</span>
            )}
          </p>
        </div>
        {!item.available && <p className="mt-1 text-sm font-medium text-danger">Esgotado. Remova para continuar.</p>}
        {item.available && item.quantity > item.stock && (
          <p className="mt-1 text-sm font-medium text-warning">Só temos {item.stock} em estoque.</p>
        )}
        {compact ? (
          <p className="mt-1 text-sm text-muted">Qtd. {item.quantity}</p>
        ) : (
          <div className="mt-auto flex items-center justify-between pt-3">
            <div className="flex items-center rounded-full border border-line bg-white">
              <button type="button" aria-label="Diminuir quantidade" onClick={() => onQuantity?.(item.quantity - 1)} className="grid size-9 place-items-center rounded-full text-ink transition hover:bg-ink/5 active:scale-90">
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">{item.quantity}</span>
              <button type="button" aria-label="Aumentar quantidade" disabled={item.quantity >= max} onClick={() => onQuantity?.(item.quantity + 1)} className="grid size-9 place-items-center rounded-full text-ink transition hover:bg-ink/5 active:scale-90 disabled:opacity-30">
                <Plus className="size-4" />
              </button>
            </div>
            <button type="button" onClick={onRemove} className="flex items-center gap-1.5 text-sm text-muted transition hover:text-danger">
              <Trash2 className="size-4" /> Remover
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
