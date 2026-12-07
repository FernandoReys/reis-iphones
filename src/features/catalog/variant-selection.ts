import type { ProductVariant } from "@/types/catalog";
import { conditionLabel, conservationLabel } from "@/lib/labels";
import { effectivePrice } from "./pricing";

export type ConditionKey = string; // "new" | "used:excellent" | ...

export function conditionKey(v: Pick<ProductVariant, "condition" | "conservation">): ConditionKey {
  return v.condition === "new" ? "new" : `used:${v.conservation}`;
}

export function conditionKeyLabel(key: ConditionKey) {
  if (key === "new") return conditionLabel.new;
  const grade = key.split(":")[1] as keyof typeof conservationLabel;
  return `Seminovo · ${conservationLabel[grade] ?? ""}`.trim();
}

export interface Selection {
  color: string;
  storage: number;
  condition: ConditionKey;
}

export function selectionOf(v: ProductVariant): Selection {
  return { color: v.color_name, storage: v.storage_gb, condition: conditionKey(v) };
}

export function findVariant(variants: ProductVariant[], s: Selection) {
  return variants.find((v) => v.color_name === s.color && v.storage_gb === s.storage && conditionKey(v) === s.condition) ?? null;
}

/**
 * Ao trocar um atributo, mantém o valor escolhido e ajusta os demais para a
 * variação mais próxima existente (prioriza estoque, depois os atributos atuais).
 */
export function selectAttribute(variants: ProductVariant[], current: Selection, change: Partial<Selection>): ProductVariant | null {
  const target = { ...current, ...change };
  const exact = findVariant(variants, target);
  if (exact) return exact;
  const [key, value] = Object.entries(change)[0] ?? [];
  const pool = variants.filter((v) => {
    const s = selectionOf(v);
    return key ? s[key as keyof Selection] === value : true;
  });
  if (!pool.length) return null;
  const score = (v: ProductVariant) => {
    const s = selectionOf(v);
    return (
      (v.stock > 0 ? 100 : 0) +
      (s.color === current.color ? 10 : 0) +
      (s.condition === current.condition ? 5 : 0) +
      (s.storage === current.storage ? 3 : 0) -
      effectivePrice(v) / 1e9
    );
  };
  return [...pool].sort((a, b) => score(b) - score(a))[0];
}

/** Melhor variação inicial: em estoque e de menor preço. */
export function defaultVariant(variants: ProductVariant[]) {
  const active = variants.filter((v) => v.is_active);
  const pool = active.some((v) => v.stock > 0) ? active.filter((v) => v.stock > 0) : active;
  return [...pool].sort((a, b) => effectivePrice(a) - effectivePrice(b))[0] ?? null;
}

export function optionAvailability(variants: ProductVariant[], current: Selection) {
  const has = (pred: (v: ProductVariant) => boolean) => variants.some((v) => pred(v) && v.stock > 0);
  return {
    color: (c: string) => has((v) => v.color_name === c && v.storage_gb === current.storage && conditionKey(v) === current.condition),
    storage: (s: number) => has((v) => v.storage_gb === s && v.color_name === current.color && conditionKey(v) === current.condition),
    condition: (k: ConditionKey) => has((v) => conditionKey(v) === k && v.color_name === current.color && v.storage_gb === current.storage),
  };
}
