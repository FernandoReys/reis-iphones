import type { Product, ProductCondition } from "@/types/catalog";
import { activeVariants, effectivePrice, isInStock, minPrice } from "./pricing";

export type SortOption = "relevancia" | "menor-preco" | "maior-preco" | "mais-vendidos" | "mais-recentes";

export const sortOptions: { value: SortOption; label: string }[] = [
  { value: "relevancia", label: "Relevância" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "mais-vendidos", label: "Mais vendidos" },
  { value: "mais-recentes", label: "Mais recentes" },
];

export interface CatalogFilters {
  q?: string;
  categoria?: string;
  modelo?: string[];
  armazenamento?: number[];
  cor?: string[];
  condicao?: ProductCondition[];
  precoMin?: number; // reais
  precoMax?: number; // reais
  disponivel?: boolean;
  ofertas?: boolean;
  ordem?: SortOption;
}

type RawParams = Record<string, string | string[] | undefined>;

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? v.split(",") : []).map((s) => s.trim()).filter(Boolean);

const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export function parseFilters(params: RawParams): CatalogFilters {
  const ordem = (Array.isArray(params.ordem) ? params.ordem[0] : params.ordem) as SortOption | undefined;
  return {
    q: (Array.isArray(params.q) ? params.q[0] : params.q)?.slice(0, 80) || undefined,
    categoria: (Array.isArray(params.categoria) ? params.categoria[0] : params.categoria) || undefined,
    modelo: list(params.modelo),
    armazenamento: list(params.armazenamento).map(Number).filter((n) => n > 0),
    cor: list(params.cor),
    condicao: list(params.condicao).filter((c): c is ProductCondition => c === "new" || c === "used"),
    precoMin: num(params.precoMin),
    precoMax: num(params.precoMax),
    disponivel: params.disponivel === "1",
    ofertas: params.ofertas === "1",
    ordem: sortOptions.some((o) => o.value === ordem) ? ordem : "relevancia",
  };
}

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Aplica filtros considerando as variações: o produto aparece se alguma variação atende a tudo. */
export function applyFilters(products: Product[], f: CatalogFilters): Product[] {
  const q = f.q ? normalize(f.q) : null;
  const filtered = products.filter((p) => {
    if (f.categoria && p.category?.slug !== f.categoria) return false;
    if (f.modelo?.length && !f.modelo.includes(p.model)) return false;
    if (f.ofertas && !p.is_on_sale && !p.variants.some((v) => v.promo_price_cents)) return false;
    if (q && !normalize(`${p.name} ${p.model} ${p.category?.name ?? ""}`).includes(q)) return false;

    return activeVariants(p).some((v) => {
      const price = effectivePrice(v) / 100;
      if (f.armazenamento?.length && !f.armazenamento.includes(v.storage_gb)) return false;
      if (f.cor?.length && !f.cor.includes(v.color_name)) return false;
      if (f.condicao?.length && !f.condicao.includes(v.condition)) return false;
      if (f.precoMin && price < f.precoMin) return false;
      if (f.precoMax && price > f.precoMax) return false;
      if (f.disponivel && v.stock <= 0) return false;
      return true;
    });
  });

  return sortProducts(filtered, f.ordem ?? "relevancia");
}

export function sortProducts(products: Product[], ordem: SortOption): Product[] {
  const arr = [...products];
  const price = (p: Product) => minPrice(p) ?? Number.MAX_SAFE_INTEGER;
  switch (ordem) {
    case "menor-preco":
      return arr.sort((a, b) => price(a) - price(b));
    case "maior-preco":
      return arr.sort((a, b) => price(b) - price(a));
    case "mais-vendidos":
      return arr.sort((a, b) => b.sales_count - a.sales_count);
    case "mais-recentes":
      return arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
    default:
      return arr.sort(
        (a, b) =>
          Number(isInStock(b)) - Number(isInStock(a)) ||
          Number(b.is_featured) - Number(a.is_featured) ||
          b.sales_count - a.sales_count,
      );
  }
}

export interface FacetOptions {
  modelos: string[];
  armazenamentos: number[];
  cores: { name: string; hex: string }[];
  precoMax: number;
}

export function buildFacets(products: Product[]): FacetOptions {
  const modelos = new Set<string>();
  const storages = new Set<number>();
  const cores = new Map<string, string>();
  let max = 0;
  for (const p of products) {
    modelos.add(p.model);
    for (const v of activeVariants(p)) {
      storages.add(v.storage_gb);
      if (!cores.has(v.color_name)) cores.set(v.color_name, v.color_hex);
      max = Math.max(max, effectivePrice(v));
    }
  }
  return {
    modelos: [...modelos].sort(),
    armazenamentos: [...storages].sort((a, b) => a - b),
    cores: [...cores].map(([name, hex]) => ({ name, hex })).sort((a, b) => a.name.localeCompare(b.name)),
    precoMax: Math.ceil(max / 100),
  };
}

export function filtersToSearchParams(f: CatalogFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.categoria) sp.set("categoria", f.categoria);
  if (f.modelo?.length) sp.set("modelo", f.modelo.join(","));
  if (f.armazenamento?.length) sp.set("armazenamento", f.armazenamento.join(","));
  if (f.cor?.length) sp.set("cor", f.cor.join(","));
  if (f.condicao?.length) sp.set("condicao", f.condicao.join(","));
  if (f.precoMin) sp.set("precoMin", String(f.precoMin));
  if (f.precoMax) sp.set("precoMax", String(f.precoMax));
  if (f.disponivel) sp.set("disponivel", "1");
  if (f.ofertas) sp.set("ofertas", "1");
  if (f.ordem && f.ordem !== "relevancia") sp.set("ordem", f.ordem);
  return sp;
}
