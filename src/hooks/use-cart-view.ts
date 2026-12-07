"use client";

import { useEffect, useState } from "react";
import { getCartView } from "@/features/cart/actions";
import type { CartItemView } from "@/features/cart/types";
import { useCart } from "./use-cart";

/** Itens do carrinho com preço e estoque atuais vindos do servidor. */
export function useCartView() {
  const cart = useCart();
  const [result, setResult] = useState<{ key: string; items: CartItemView[] } | null>(null);
  const key = JSON.stringify(cart.lines);

  useEffect(() => {
    const lines = JSON.parse(key) as typeof cart.lines;
    if (!lines.length) return;
    let alive = true;
    getCartView(lines)
      .then((items) => alive && setResult({ key, items }))
      .catch(() => alive && setResult({ key, items: [] }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Enquanto atualiza, mantém a última versão na tela para evitar piscadas.
  const items: CartItemView[] | null = !cart.lines.length ? [] : result ? result.items : null;
  return { ...cart, items, loading: items === null, refreshing: result?.key !== key && cart.lines.length > 0 };
}
