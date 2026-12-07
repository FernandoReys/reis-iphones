import "server-only";
import { createClient } from "@/lib/supabase/server";
import { mapProduct, PRODUCT_SELECT } from "@/features/catalog/queries";
import type { Category, Product } from "@/types/catalog";

export async function adminGetProducts(): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false });
  return (data ?? []).map(mapProduct);
}

export async function adminGetProduct(id: string): Promise<Product | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
  return data ? mapProduct(data) : null;
}

export async function adminGetCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("sort_order");
  return data ?? [];
}
