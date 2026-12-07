import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { adminGetCategories, adminGetProduct } from "@/features/admin/queries";
import { ProductForm } from "@/components/admin/product-form";
import { ImageManager } from "@/components/admin/image-manager";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Editar produto" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([adminGetProduct(id), adminGetCategories()]);
  if (!product) notFound();
  return (
    <>
      <Link href="/admin/produtos" className="text-sm text-muted hover:text-ink">← Produtos</Link>
      <PageHeader
        title={product.name}
        description={`${product.variants.length} variações · ${product.status === "active" ? "visível na loja" : "rascunho"}`}
        action={product.status === "active" ? <Link href={`/produtos/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm text-brand">Ver na loja <ExternalLink className="size-3.5" /></Link> : undefined}
      />
      <div className="space-y-6">
        <ImageManager productId={product.id} images={product.images} colors={[...new Set(product.variants.map((v) => v.color_name))]} />
        <ProductForm product={product} categories={categories} />
      </div>
    </>
  );
}
