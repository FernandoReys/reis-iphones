import Link from "next/link";
import { adminGetCategories } from "@/features/admin/queries";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  const categories = await adminGetCategories();
  return (
    <>
      <Link href="/admin/produtos" className="text-sm text-muted hover:text-ink">← Produtos</Link>
      <PageHeader title="Novo produto" description="Depois de criar, você poderá enviar as imagens." />
      <ProductForm product={null} categories={categories} />
    </>
  );
}
