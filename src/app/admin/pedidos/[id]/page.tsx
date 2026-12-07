import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { getOrderDetail } from "@/features/account/queries";
import { OrderDetailView } from "@/components/account/order-detail";
import { OrderActions } from "@/components/admin/order-actions";
import { PageHeader } from "@/components/admin/ui";
import { orderStatusLabel } from "@/lib/labels";
import { formatDate } from "@/utils/format";

export const metadata = { title: "Pedido" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderDetail(id);
  if (!order) notFound();
  const phone = order.customer_phone.replace(/\D/g, "");
  const wa = phone ? `https://wa.me/55${phone}?text=${encodeURIComponent(`Olá, ${order.customer_name.split(" ")[0]}! Aqui é da Reis iPhones, sobre a sua reserva #${order.order_number}.`)}` : null;

  return (
    <>
      <Link href="/admin/pedidos" className="text-sm text-muted hover:text-ink">← Pedidos</Link>
      <PageHeader
        title={`Pedido #${order.order_number}`}
        action={wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-success px-4 text-sm font-medium text-white"><MessageCircle className="size-4" /> WhatsApp do cliente</a> : undefined}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <OrderDetailView order={order} showCustomer />
        <div className="space-y-6">
          <OrderActions orderId={order.id} status={order.status} fulfillment={order.fulfillment_method} />
          <div className="rounded-2xl bg-white p-5 shadow-soft">
            <h3 className="mb-3 font-semibold">Histórico</h3>
            <ol className="space-y-3 text-sm">
              {order.history.map((h) => (
                <li key={h.id}>
                  <p className="font-medium">{orderStatusLabel[h.status]}</p>
                  <p className="text-xs text-muted">{formatDate(h.created_at, true)}{h.note ? ` · ${h.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </>
  );
}
