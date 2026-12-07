import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Table } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { fulfillmentLabel, orderStatusLabel, orderStatusTone, paymentMethodLabel } from "@/lib/labels";
import { formatDate, formatPrice } from "@/utils/format";
import type { Order, OrderStatus } from "@/types/order";

export const metadata = { title: "Pedidos" };

const filters: (OrderStatus | "todos")[] = ["todos", "pending", "confirmed", "ready_for_pickup", "shipped", "delivered", "canceled"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = filters.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : "todos";
  const supabase = await createClient();
  let query = supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (status !== "todos") query = query.eq("status", status);
  const q = sp.q?.trim();
  if (q) {
    query = /^\d+$/.test(q) ? query.eq("order_number", Number(q)) : query.ilike("customer_name", `%${q.replace(/[%_]/g, "")}%`);
  }
  const { data } = await query;
  const orders = (data ?? []) as Order[];

  return (
    <>
      <PageHeader title="Pedidos" description="Reservas feitas pelo site. Registre o pagamento presencial ao receber." />
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {filters.map((f) => (
          <Link key={f} href={f === "todos" ? "/admin/pedidos" : `/admin/pedidos?status=${f}`} className={buttonClasses(status === f ? "dark" : "outline", "sm")}>
            {f === "todos" ? "Todos" : orderStatusLabel[f]}
          </Link>
        ))}
      </div>
      <form className="mb-4">
        {status !== "todos" && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Nº do pedido ou nome do cliente" className="h-11 w-full max-w-sm rounded-full border border-line bg-white px-4 text-sm focus:border-brand focus:outline-none" />
      </form>
      {orders.length ? (
        <Table>
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Status</th><th>Recebimento</th><th>Pagamento</th><th>Data</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/pedidos/${o.id}`} className="font-medium text-brand hover:underline">#{o.order_number}</Link></td>
                <td>{o.customer_name}</td>
                <td><Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge></td>
                <td className="text-muted">{fulfillmentLabel[o.fulfillment_method]}</td>
                <td className="text-muted">{paymentMethodLabel[o.payment_method]}</td>
                <td className="text-muted">{formatDate(o.created_at, true)}</td>
                <td className="text-right font-medium tabular-nums">{formatPrice(o.total_cents)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <p className="rounded-2xl bg-white p-6 text-sm text-muted shadow-soft">Nenhum pedido encontrado.</p>}
    </>
  );
}
