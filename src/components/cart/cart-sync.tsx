"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/hooks/use-session";
import { useCart } from "@/hooks/use-cart";
import { loadServerCart, saveServerCart } from "@/features/cart/actions";
import { normalizeLines } from "@/features/cart/totals";

/** Mantém o carrinho salvo na conta do cliente (quando logado), além do navegador. */
export function CartSync() {
  const session = useSession();
  const { lines, replace } = useCart();
  const mergedFor = useRef<string | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    if (session.status !== "authenticated" || !session.userId || mergedFor.current === session.userId) return;
    mergedFor.current = session.userId;
    ready.current = false;
    loadServerCart()
      .then((remote) => {
        if (remote?.length) {
          const local = new Map(lines.map((l) => [l.variantId, l.quantity]));
          const merged = [...lines];
          for (const r of remote) if (!local.has(r.variantId)) merged.push(r);
          replace(normalizeLines(merged));
        }
      })
      .finally(() => {
        ready.current = true;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.status, session.userId]);

  useEffect(() => {
    if (session.status !== "authenticated" || !ready.current) return;
    const t = setTimeout(() => void saveServerCart(lines), 800);
    return () => clearTimeout(t);
  }, [lines, session.status]);

  return null;
}
