import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getOrderDetail } from "@/features/account/queries";
import { buildOrderWhatsappMessage } from "@/features/checkout/whatsapp";
import { storeConfig, whatsappLink } from "@/config/store";
import { OrderDetailView } from "@/components/account/order-detail";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Reserva confirmada", robots: { index: false } };

export default async function OrderConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/pedido/${id}`);
  const order = await getOrderDetail(id);
  if (!order) notFound();

  const wa = whatsappLink(buildOrderWhatsappMessage(order, order.items));
  const isPending = order.status === "pending";

  return (
    <div className="container-page max-w-5xl pt-10 sm:pt-14">
      <div className="mb-10 text-center">
        <CheckCircle2 className="mx-auto size-14 text-success" strokeWidth={1.6} />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          {isPending ? "Reserva feita!" : "Pedido atualizado"}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          {isPending
            ? `Sua reserva #${order.order_number} está separada. Envie o resumo para o nosso WhatsApp para combinarmos ${order.fulfillment_method === "pickup" ? "a retirada" : "a entrega"} e o pagamento presencial.`
            : `Acompanhe aqui o andamento do pedido #${order.order_number}.`}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-success px-7 font-medium text-white shadow-[0_8px_20px_-10px_rgb(22_163_74/0.8)] transition hover:bg-success/90 active:scale-[0.97]">
              <MessageCircle className="size-5" /> Enviar reserva no WhatsApp
            </a>
          ) : (
            <p className="text-sm text-muted">Nossa equipe entrará em contato pelo telefone informado.</p>
          )}
          <ButtonLink href="/conta/pedidos" variant="outline" size="lg">Ver meus pedidos</ButtonLink>
        </div>
        {storeConfig.address && order.fulfillment_method === "pickup" && (
          <p className="mt-4 text-sm text-muted">Endereço para retirada: {storeConfig.address}</p>
        )}
      </div>
      <OrderDetailView order={order} />
    </div>
  );
}
