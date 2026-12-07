"use client";

import { useSyncExternalStore } from "react";
import { cartStore } from "@/features/cart/cart-store";

export function useCart() {
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return {
    lines,
    count,
    add: cartStore.add,
    setQuantity: cartStore.setQuantity,
    remove: cartStore.remove,
    replace: cartStore.replace,
    clear: cartStore.clear,
  };
}
