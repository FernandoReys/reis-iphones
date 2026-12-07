import Link from "next/link";
import { Plus } from "lucide-react";
import { adminGetProducts } from "@/features/admin/queries";
import { minPrice } from "@/features/catalog/pricing";
import { PageHeader, Table } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/utils/format";

export const metadata = { title: "Produtos" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const all = await adminGetProducts();
  const products = q ? all.filter((p) => `${p.name} ${p.model}`.toLowerCase().includes(q.toLowerCase())) : all;

  return (
    <>
      <PageHeader title="Produtos" description={`${all.length} produtos cadastrados`} action={<ButtonLink href="/admin/produtos/novo"><Plus className="size-4" /> Novo produto</ButtonLink>} />
      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou modelo" className="h-11 w-full max-w-sm rounded-full border border-line bg-white px-4 text-sm focus:border-brand focus:outline-none" />
      </form>
      <Table>
        <thead><tr><th>Produto</th><th>Status</th><th>Variações</th><th className="text-right">Estoque</th><th className="text-right">A partir de</th></tr></thead>
        <tbody>
          {products.map((p) => {
            const stock = p.variants.reduce((s, v) => s + (v.is_active ? v.stock : 0), 0);
            const price = minPrice(p);
            return (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/produtos/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                  <p className="text-xs text-muted">{p.category?.name ?? "Sem categoria"}{p.is_on_sale ? " · Promoção" : ""}{p.is_featured ? " · Destaque" : ""}</p>
                </td>
                <td><Badge tone={p.status === "active" ? "success" : "neutral"}>{p.status === "active" ? "Ativo" : "Rascunho"}</Badge></td>
                <td className="text-muted">{p.variants.length}</td>
                <td className={`text-right font-medium tabular-nums ${stock === 0 ? "text-danger" : stock <= 3 ? "text-warning" : ""}`}>{stock}</td>
                <td className="text-right tabular-nums">{price ? formatPrice(price) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
