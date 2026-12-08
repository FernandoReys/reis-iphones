// Gera supabase/seed.sql e src/content/demo-catalog.json a partir de
// supabase/seed/catalog.source.json. Rode com: npm run seed:generate
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = JSON.parse(readFileSync(path.join(root, "supabase/seed/catalog.source.json"), "utf8"));

function uuid(name) {
  const h = createHash("sha1").update(`reis-iphones:${name}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const sql = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${String(v).replace(/'/g, "''")}'`;
};

const baseDate = Date.parse("2026-01-01T12:00:00Z");
const categories = source.categories.map((c) => ({ id: uuid(`category:${c.slug}`), ...c }));
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

const products = source.products.map((p, index) => {
  const id = uuid(`product:${p.slug}`);
  const variants = [];
  for (const offer of p.offers) {
    const colors = offer.condition === "used" ? p.colors.slice(0, 2) : p.colors;
    for (const color of colors) {
      const conservation = offer.conservation ?? null;
      const key = `${p.slug}:${slugify(color.name)}:${offer.storage}:${offer.condition}:${conservation ?? "na"}`;
      variants.push({
        id: uuid(`variant:${key}`),
        product_id: id,
        sku: `RI-${slugify(p.slug).toUpperCase()}-${offer.storage}-${slugify(color.name).toUpperCase().slice(0, 6)}-${offer.condition === "new" ? "N" : "S"}${conservation ? "-" + conservation.slice(0, 2).toUpperCase() : ""}`,
        color_name: color.name,
        color_hex: color.hex,
        storage_gb: offer.storage,
        condition: offer.condition,
        conservation,
        battery_health: null,
        price_cents: offer.price,
        promo_price_cents: offer.promo ?? null,
        // Cores marcadas com "available": false (sem foto real ainda) entram sem estoque.
        stock: color.available === false ? 0 : offer.stock,
        warranty_months: offer.warranty,
        is_active: true,
      });
    }
  }
  return {
    id,
    category_id: catBySlug[p.category].id,
    category: { id: catBySlug[p.category].id, slug: p.category, name: catBySlug[p.category].name },
    name: p.name,
    slug: p.slug,
    model: p.model,
    description: p.description,
    specs: [],
    art_style: p.art,
    is_featured: p.is_featured,
    is_new_release: p.is_new_release,
    is_on_sale: p.is_on_sale,
    status: "active",
    sales_count: 0,
    seo_title: null,
    seo_description: null,
    created_at: new Date(baseDate + index * 86400000).toISOString(),
    images: [],
    variants,
  };
});

writeFileSync(
  path.join(root, "src/content/demo-catalog.json"),
  JSON.stringify({ categories, products }, null, 2) + "\n",
);

let out = `-- Gerado por scripts/generate-seed.mjs. Não edite manualmente.\n-- ${source._aviso}\n\nbegin;\n\n`;
for (const c of categories) {
  out += `insert into public.categories (id, name, slug, description, sort_order) values (${sql(c.id)}, ${sql(c.name)}, ${sql(c.slug)}, ${sql(c.description)}, ${c.sort_order}) on conflict (slug) do nothing;\n`;
}
out += "\n";
for (const p of products) {
  out += `insert into public.products (id, category_id, name, slug, model, description, art_style, is_featured, is_new_release, is_on_sale, status, created_at) values (${[
    p.id, p.category_id, p.name, p.slug, p.model, p.description, p.art_style, p.is_featured, p.is_new_release, p.is_on_sale, p.status, p.created_at,
  ].map(sql).join(", ")}) on conflict (slug) do nothing;\n`;
  for (const v of p.variants) {
    out += `insert into public.product_variants (id, product_id, sku, color_name, color_hex, storage_gb, condition, conservation, price_cents, promo_price_cents, stock, warranty_months) values (${[
      v.id, v.product_id, v.sku, v.color_name, v.color_hex, v.storage_gb, v.condition, v.conservation, v.price_cents, v.promo_price_cents, v.stock, v.warranty_months,
    ].map(sql).join(", ")}) on conflict (sku) do nothing;\n`;
  }
  out += "\n";
}
out += "commit;\n";
writeFileSync(path.join(root, "supabase/seed.sql"), out);
console.log(`Gerados ${categories.length} categorias, ${products.length} produtos, ${products.reduce((n, p) => n + p.variants.length, 0)} variações.`);
