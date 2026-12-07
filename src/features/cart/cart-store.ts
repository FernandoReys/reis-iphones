"use client";

import type { CartLine } from "./types";
import { MAX_QTY_PER_ITEM } from "./types";

const KEY = "reis-iphones:cart:v1";
type Listener = () => void;

let lines: CartLine[] = [];
let loaded = false;
const listeners = new Set<Listener>();
const EMPTY: CartLine[] = [];

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    lines = Array.isArray(raw)
      ? raw.filter((l) => typeof l?.variantId === "string" && Number.isInteger(l?.quantity) && l.quantity > 0)
      : [];
  } catch {
    lines = [];
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      emit();
    }
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function persist(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // armazenamento indisponível (modo privado): segue apenas em memória
  }
  emit();
}

export const cartStore = {
  subscribe(listener: Listener) {
    load();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    load();
    return lines;
  },
  getServerSnapshot() {
    return EMPTY;
  },
  add(variantId: string, quantity = 1) {
    const existing = lines.find((l) => l.variantId === variantId);
    persist(
      existing
        ? lines.map((l) =>
            l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY_PER_ITEM, l.quantity + quantity) } : l,
          )
        : [...lines, { variantId, quantity: Math.min(MAX_QTY_PER_ITEM, quantity) }],
    );
  },
  setQuantity(variantId: string, quantity: number) {
    if (quantity <= 0) return cartStore.remove(variantId);
    persist(lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY_PER_ITEM, quantity) } : l)));
  },
  remove(variantId: string) {
    persist(lines.filter((l) => l.variantId !== variantId));
  },
  replace(next: CartLine[]) {
    persist(next);
  },
  clear() {
    persist([]);
  },
};

const COUPON_KEY = "reis-iphones:coupon";

/** Cupom digitado no carrinho; o servidor revalida tudo no checkout. */
export const couponStorage = {
  get(): string {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem(COUPON_KEY) ?? "";
  },
  set(code: string) {
    if (code) window.sessionStorage.setItem(COUPON_KEY, code);
    else window.sessionStorage.removeItem(COUPON_KEY);
  },
};
