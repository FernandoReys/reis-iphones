import "server-only";
import { cache } from "react";
import demoCatalog from "@/content/demo-catalog.json";
import { localProductPhotos } from "@/content/product-photos";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, Product, ProductSpec, Review } from "@/types/catalog";

export const PRODUCT_SELECT =
  "*, category:categories(id,name,slug), variants:product_variants(*), images:product_images(id,url,alt,color_name,sort_order)";

type Row = Record<string, unknown>;

export function mapProduct(row: Row): Product {
  const p = row as unknown as Product & { specs: unknown };
  const specs = Array.isArray(p.specs)
    ? (p.specs as ProductSpec[]).filter((s) => s && typeof s.label === "string" && typeof s.value === "string")
    : [];
  return {
    ...p,
    specs,
    images: p.images?.length
      ? [...p.images].sort((a, b) => a.sort_order - b.sort_order)
      : localProductPhotos(p.slug, p.name),
    variants: [...(p.variants ?? [])].sort(
      (a, b) => a.storage_gb - b.storage_gb || a.condition.localeCompare(b.condition) || a.color_name.localeCompare(b.color_name),
    ),
  };
}

const demoProducts = (demoCatalog.products as unknown as Row[]).map(mapProduct);

export const getCatalog = cache(async (): Promise<Product[]> => {
  if (!isSupabaseConfigured()) return demoProducts;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "active");
  if (error) throw new Error(`Falha ao carregar catálogo: ${error.message}`);
  return (data ?? []).map(mapProduct);
});

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  if (!isSupabaseConfigured()) return demoProducts.find((p) => p.slug === slug) ?? null;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(`Falha ao carregar produto: ${error.message}`);
  return data ? mapProduct(data) : null;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured()) return demoCatalog.categories as Category[];
  const { data, error } = await createPublicClient()
    .from("categories")
    .select("id,name,slug,description,sort_order")
    .order("sort_order");
  if (error) throw new Error(`Falha ao carregar categorias: ${error.message}`);
  return data ?? [];
});

export async function getProductReviews(productId: string): Promise<Review[]> {
  if (!isSupabaseConfigured()) return [];
  const { data } = await createPublicClient()
    .from("reviews")
    .select("id,product_id,rating,title,comment,author_name,created_at")
    .eq("product_id", productId)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(30);
  return data ?? [];
}

export async function getLatestReviews(limit = 6): Promise<Review[]> {
  if (!isSupabaseConfigured()) return [];
  const { data } = await createPublicClient()
    .from("reviews")
    .select("id,product_id,rating,title,comment,author_name,created_at,product:products(name,slug)")
    .eq("is_published", true)
    .gte("rating", 4)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as Review[];
}

export function relatedProducts(all: Product[], product: Product, limit = 4) {
  return all
    .filter((p) => p.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.category_id === product.category_id) - Number(a.category_id === product.category_id) ||
        b.sales_count - a.sales_count,
    )
    .slice(0, limit);
}
