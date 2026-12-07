import { describe, expect, it } from "vitest";
import demo from "@/content/demo-catalog.json";
import { applyFilters, buildFacets, filtersToSearchParams, parseFilters } from "@/features/catalog/filters";
import { cheapestVariant, discountPercent, effectivePrice, installmentPlan } from "@/features/catalog/pricing";
import { defaultVariant, findVariant, selectAttribute, selectionOf } from "@/features/catalog/variant-selection";
import type { Product } from "@/types/catalog";

const products = demo.products as unknown as Product[];

describe("preços", () => {
  it("usa o preço promocional quando existe", () => {
    expect(effectivePrice({ price_cents: 1000, promo_price_cents: 900 })).toBe(900);
    expect(effectivePrice({ price_cents: 1000, promo_price_cents: null })).toBe(1000);
    expect(discountPercent({ price_cents: 1000, promo_price_cents: 900 })).toBe(10);
  });

  it("parcelas respeitam o limite sem juros e a parcela mínima", () => {
    const cfg = { max: 12, interestFree: 10, minInstallmentCents: 10000 };
    expect(installmentPlan(1_000_000, cfg)).toEqual({ count: 10, valueCents: 100000 });
    expect(installmentPlan(25000, cfg)).toEqual({ count: 2, valueCents: 12500 });
    expect(installmentPlan(5000, cfg).count).toBe(1);
  });

  it("menor preço considera apenas variações com estoque quando há alguma", () => {
    const p = { variants: [
      { ...products[0].variants[0], price_cents: 100, promo_price_cents: null, stock: 0, is_active: true },
      { ...products[0].variants[0], id: "b", price_cents: 200, promo_price_cents: null, stock: 3, is_active: true },
    ] } as Product;
    expect(cheapestVariant(p)?.id).toBe("b");
  });
});

describe("filtros do catálogo", () => {
  it("interpreta a query string com segurança", () => {
    const f = parseFilters({ condicao: "used,xx", armazenamento: "128,abc", ordem: "hack", precoMax: "-5" });
    expect(f.condicao).toEqual(["used"]);
    expect(f.armazenamento).toEqual([128]);
    expect(f.ordem).toBe("relevancia");
    expect(f.precoMax).toBeUndefined();
  });

  it("filtra por condição considerando as variações", () => {
    const used = applyFilters(products, { condicao: ["used"] });
    expect(used.length).toBeGreaterThan(0);
    expect(used.every((p) => p.variants.some((v) => v.condition === "used"))).toBe(true);
    expect(used.find((p) => p.slug === "iphone-17-pro")).toBeUndefined();
  });

  it("combina cor e armazenamento na mesma variação", () => {
    const r = applyFilters(products, { cor: ["Lavanda"], armazenamento: [512] });
    expect(r.map((p) => p.slug)).toEqual(["iphone-17"]);
  });

  it("filtra por faixa de preço (em reais)", () => {
    const r = applyFilters(products, { precoMax: 2500 });
    expect(r.every((p) => p.variants.some((v) => effectivePrice(v) <= 250000))).toBe(true);
    expect(r.some((p) => p.slug === "iphone-13")).toBe(true);
  });

  it("ordena por menor e maior preço", () => {
    const asc = applyFilters(products, { ordem: "menor-preco" });
    const desc = applyFilters(products, { ordem: "maior-preco" });
    expect(asc[0].slug).toBe("iphone-13");
    expect(desc[0].slug).toBe("iphone-17-pro-max");
  });

  it("busca ignora acentos e maiúsculas", () => {
    expect(applyFilters(products, { q: "IPHONE AIR" }).map((p) => p.slug)).toContain("iphone-air");
  });

  it("gera facetas e volta para a URL", () => {
    const f = buildFacets(products);
    expect(f.armazenamentos).toContain(1024);
    expect(filtersToSearchParams({ condicao: ["new"], ordem: "mais-vendidos" }).toString()).toBe("condicao=new&ordem=mais-vendidos");
  });
});

describe("seleção de variações", () => {
  const p = products.find((x) => x.slug === "iphone-16")!;

  it("começa pela variação em estoque mais barata", () => {
    const v = defaultVariant(p.variants)!;
    expect(v.stock).toBeGreaterThan(0);
    expect(effectivePrice(v)).toBe(Math.min(...p.variants.filter((x) => x.stock > 0).map(effectivePrice)));
  });

  it("ao trocar a condição para seminovo, ajusta cor e capacidade existentes", () => {
    const start = p.variants.find((v) => v.color_name === "Ultramarino" && v.storage_gb === 256 && v.condition === "new")!;
    const next = selectAttribute(p.variants, selectionOf(start), { condition: "used:excellent" })!;
    expect(next.condition).toBe("used");
    expect(findVariant(p.variants, selectionOf(next))?.id).toBe(next.id);
  });

  it("troca de cor mantém capacidade e condição quando possível", () => {
    const start = p.variants.find((v) => v.color_name === "Preto" && v.storage_gb === 256 && v.condition === "new")!;
    const next = selectAttribute(p.variants, selectionOf(start), { color: "Rosa" })!;
    expect([next.color_name, next.storage_gb, next.condition]).toEqual(["Rosa", 256, "new"]);
  });
});
