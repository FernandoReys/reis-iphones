import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getOrderDetail } from "@/features/account/queries";
import { buildOrderWhatsappMessage } from "@/features/checkout/whatsapp";
import { whatsappLink } from "@/config/store";
import { OrderDetailView } from "@/components/account/order-detail";

export const metadata: Metadata = { title: "Detalhes do pedido", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/conta/pedidos/${id}`);
  const order = await getOrderDetail(id);
  if (!order) notFound();
  const wa = whatsappLink(
    order.status === "pending" ? buildOrderWhatsappMessage(order, order.items) : `Olá! Tenho uma dúvida sobre o pedido #${order.order_number}.`,
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/conta/pedidos" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Meus pedidos</Link>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-success px-4 text-sm font-medium text-white">
            <MessageCircle className="size-4" /> Falar sobre este pedido
          </a>
        )}
      </div>
      <OrderDetailView order={order} />
    </div>
  );
}
