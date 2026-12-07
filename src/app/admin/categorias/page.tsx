import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/category-manager";
import type { Category } from "@/types/catalog";

export const metadata = { title: "Categorias" };

export default async function CategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*, products(count)").order("sort_order");
  const categories = (data ?? []).map((c) => ({ ...(c as Category), products: (c.products as { count: number }[])?.[0]?.count ?? 0 }));
  return (
    <>
      <PageHeader title="Categorias" description="Organizam o catálogo e os filtros da loja." />
      <CategoryManager categories={categories} />
    </>
  );
}
