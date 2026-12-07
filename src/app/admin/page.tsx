import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Stat, Table } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { orderStatusLabel, orderStatusTone } from "@/lib/labels";
import { formatDate, formatPrice } from "@/utils/format";
import type { Order } from "@/types/order";

export const metadata = { title: "Dashboard" };

type Dashboard = {
  revenue_cents: number;
  revenue_month_cents: number;
  sales_count: number;
  pending_count: number;
  products_count: number;
  active_products_count: number;
  low_stock: { id: string; sku: string; stock: number; product_id: string; name: string; label: string }[];
  top_products: { product_id: string; name: string; quantity: number; revenue_cents: number }[];
};

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [{ data, error }, { data: recent }] = await Promise.all([
    supabase.rpc("admin_dashboard"),
    supabase.from("orders").select("id, order_number, customer_name, status, total_cents, created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  if (error || !data) return <p className="text-danger">Não foi possível carregar o dashboard.</p>;
  const d = data as Dashboard;

  return (
    <>
      <PageHeader title="Dashboard" description="Valores consideram apenas pedidos com pagamento confirmado." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Faturamento total" value={formatPrice(d.revenue_cents)} hint={`${formatPrice(d.revenue_month_cents)} neste mês`} />
        <Stat label="Vendas confirmadas" value={String(d.sales_count)} />
        <Stat label="Reservas aguardando pagamento" value={String(d.pending_count)} tone={d.pending_count ? "warning" : undefined} />
        <Stat label="Produtos cadastrados" value={String(d.products_count)} hint={`${d.active_products_count} ativos na loja`} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">Estoque baixo (até 2 unidades)</h2>
          {d.low_stock.length ? (
            <Table>
              <thead><tr><th>Produto</th><th>Variação</th><th className="text-right">Estoque</th></tr></thead>
              <tbody>
                {d.low_stock.map((v) => (
                  <tr key={v.id}>
                    <td><Link href={`/admin/produtos/${v.product_id}`} className="font-medium hover:underline">{v.name}</Link></td>
                    <td className="text-muted">{v.label}</td>
                    <td className={`text-right font-semibold ${v.stock === 0 ? "text-danger" : "text-warning"}`}>{v.stock}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p className="rounded-2xl bg-white p-5 text-sm text-muted shadow-soft">Nenhuma variação com estoque baixo.</p>}
        </section>

        <section>
          <h2 className="mb-3 font-semibold">Mais vendidos</h2>
          {d.top_products.length ? (
            <Table>
              <thead><tr><th>Produto</th><th className="text-right">Unidades</th><th className="text-right">Receita</th></tr></thead>
              <tbody>
                {d.top_products.map((p) => (
                  <tr key={p.product_id ?? p.name}>
                    <td className="font-medium">{p.name}</td>
                    <td className="text-right tabular-nums">{p.quantity}</td>
                    <td className="text-right tabular-nums">{formatPrice(Number(p.revenue_cents))}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p className="rounded-2xl bg-white p-5 text-sm text-muted shadow-soft">Ainda não há vendas confirmadas.</p>}
        </section>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Pedidos recentes</h2>
          <Link href="/admin/pedidos" className="text-sm text-brand">Ver todos</Link>
        </div>
        {recent?.length ? (
          <Table>
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Status</th><th>Data</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {(recent as Order[]).map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/pedidos/${o.id}`} className="font-medium hover:underline">#{o.order_number}</Link></td>
                  <td>{o.customer_name}</td>
                  <td><Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge></td>
                  <td className="text-muted">{formatDate(o.created_at, true)}</td>
                  <td className="text-right tabular-nums">{formatPrice(o.total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="rounded-2xl bg-white p-5 text-sm text-muted shadow-soft">Nenhum pedido ainda.</p>}
      </section>
    </>
  );
}
