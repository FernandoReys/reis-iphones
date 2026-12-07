import { z } from "zod";

const money = z.coerce
  .number({ error: "Informe um valor." })
  .positive("Deve ser maior que zero.")
  .max(1_000_000)
  .transform((v) => Math.round(v * 100));

const optionalMoney = z
  .union([z.literal(""), z.null(), z.undefined(), z.coerce.number().positive().max(1_000_000)])
  .transform((v) => (typeof v === "number" ? Math.round(v * 100) : null));

export const variantSchema = z
  .object({
    id: z.uuid().optional().or(z.literal("")),
    sku: z.string().trim().min(3, "SKU obrigatório.").max(64).regex(/^[A-Za-z0-9_-]+$/, "Use letras, números, - e _."),
    color_name: z.string().trim().min(2, "Cor obrigatória.").max(40),
    color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida."),
    storage_gb: z.coerce.number().int().positive("Escolha a capacidade."),
    condition: z.enum(["new", "used"]),
    conservation: z.enum(["excellent", "very_good", "good"]).nullable().optional().or(z.literal("")),
    battery_health: z.union([z.literal(""), z.null(), z.undefined(), z.coerce.number().int().min(0).max(100)]).transform((v) => (typeof v === "number" ? v : null)),
    price: money,
    promo_price: optionalMoney,
    stock: z.coerce.number().int().min(0, "Estoque não pode ser negativo.").max(100000),
    warranty_months: z.coerce.number().int().min(0).max(60),
    is_active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.condition === "used" && !v.conservation) {
      ctx.addIssue({ code: "custom", path: ["conservation"], message: "Informe o estado de conservação." });
    }
    if (v.promo_price !== null && v.promo_price >= v.price) {
      ctx.addIssue({ code: "custom", path: ["promo_price"], message: "Promoção deve ser menor que o preço." });
    }
  })
  .transform((v) => ({
    ...v,
    id: v.id || undefined,
    conservation: v.condition === "used" ? (v.conservation || null) : null,
    battery_health: v.condition === "used" ? v.battery_health : null,
  }));

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Nome obrigatório.").max(120),
    slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens."),
    model: z.string().trim().min(2, "Modelo obrigatório.").max(80),
    category_id: z.uuid().nullable().or(z.literal("")).transform((v) => v || null),
    description: z.string().trim().max(5000),
    status: z.enum(["active", "draft"]),
    art_style: z.enum(["standard", "pro", "air"]),
    is_featured: z.boolean(),
    is_new_release: z.boolean(),
    is_on_sale: z.boolean(),
    seo_title: z.string().trim().max(70).optional().transform((v) => v || null),
    seo_description: z.string().trim().max(170).optional().transform((v) => v || null),
    specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(200) })).max(40),
    variants: z.array(variantSchema).min(1, "Cadastre ao menos uma variação.").max(200),
  })
  .superRefine((p, ctx) => {
    const skus = new Set<string>();
    const combos = new Set<string>();
    p.variants.forEach((v, i) => {
      if (skus.has(v.sku)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "SKU repetido." });
      skus.add(v.sku);
      const key = `${v.color_name}|${v.storage_gb}|${v.condition}|${v.conservation ?? ""}`;
      if (combos.has(key)) ctx.addIssue({ code: "custom", path: ["variants", i, "color_name"], message: "Variação repetida." });
      combos.add(key);
    });
  });

export type ProductFormInput = z.input<typeof productSchema>;
export type ProductFormData = z.output<typeof productSchema>;

export const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Use de 3 a 30 letras, números, - ou _."),
    description: z.string().trim().max(200).optional().transform((v) => v || null),
    discount_type: z.enum(["percent", "fixed"]),
    discount_value: z.coerce.number().positive("Informe o desconto."),
    min_subtotal: z.union([z.literal(""), z.undefined(), z.coerce.number().min(0)]).transform((v) => (typeof v === "number" ? Math.round(v * 100) : 0)),
    max_uses: z.union([z.literal(""), z.undefined(), z.coerce.number().int().positive()]).transform((v) => (typeof v === "number" ? v : null)),
    starts_at: z.string().optional().transform((v) => (v ? new Date(v).toISOString() : null)),
    ends_at: z.string().optional().transform((v) => (v ? new Date(v).toISOString() : null)),
  })
  .superRefine((c, ctx) => {
    if (c.discount_type === "percent" && (c.discount_value < 1 || c.discount_value > 90)) {
      ctx.addIssue({ code: "custom", path: ["discount_value"], message: "Percentual entre 1 e 90." });
    }
    if (c.starts_at && c.ends_at && c.starts_at >= c.ends_at) {
      ctx.addIssue({ code: "custom", path: ["ends_at"], message: "O fim deve ser depois do início." });
    }
  })
  .transform((c) => ({
    ...c,
    discount_value: c.discount_type === "percent" ? Math.round(c.discount_value) : Math.round(c.discount_value * 100),
  }));

export type CouponFormInput = z.input<typeof couponSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nome obrigatório.").max(60),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens."),
  description: z.string().trim().max(300).optional().transform((v) => v || null),
  sort_order: z.coerce.number().int().min(0).max(999),
});

export type CategoryFormInput = z.input<typeof categorySchema>;
