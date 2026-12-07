import type { OrderDetail } from "@/types/order";
import { fulfillmentLabel, orderStatusLabel, orderStatusTone, paymentMethodLabel, paymentStatusLabel } from "@/lib/labels";
import { formatCep, formatDate, formatPhone, formatPrice } from "@/utils/format";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { OrderTimeline } from "./order-timeline";

export function OrderDetailView({ order, showCustomer }: { order: OrderDetail; showCustomer?: boolean }) {
  const a = order.shipping_address;
  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Pedido feito em {formatDate(order.created_at, true)}</p>
            <h2 className="text-xl font-semibold">Reserva #{order.order_number}</h2>
          </div>
          <Badge tone={orderStatusTone[order.status]}>{orderStatusLabel[order.status]}</Badge>
        </div>
        <OrderTimeline order={order} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-5 sm:p-7">
          <h3 className="mb-4 font-semibold">Itens</h3>
          <ul className="divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-[15px]">
                <span>
                  <span className="font-medium">{i.quantity}x {i.product_name}</span>
                  <span className="block text-sm text-muted">{i.variant_label} · SKU {i.sku}</span>
                </span>
                <span className="tabular-nums">{formatPrice(i.total_cents)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
            <Row k="Subtotal" v={formatPrice(order.subtotal_cents)} />
            {order.discount_cents > 0 && <Row k={`Desconto${order.coupon_code ? ` (${order.coupon_code})` : ""}`} v={`- ${formatPrice(order.discount_cents)}`} />}
            <Row k="Frete" v={order.shipping_cents ? formatPrice(order.shipping_cents) : "Grátis"} />
            <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total_cents)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-6">
          <Card className="space-y-3 p-5 text-[15px] sm:p-6">
            <h3 className="font-semibold">Recebimento e pagamento</h3>
            <p><span className="text-muted">Recebimento:</span> {fulfillmentLabel[order.fulfillment_method]}</p>
            {a && (
              <p className="text-muted">
                {a.recipient}<br />{a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""}<br />
                {a.district}, {a.city}/{a.state} · {formatCep(a.cep)}
              </p>
            )}
            <p><span className="text-muted">Pagamento:</span> {paymentMethodLabel[order.payment_method]}</p>
            {order.payments.filter((p) => p.status !== "canceled").map((p) => (
              <p key={p.id} className="text-sm text-muted">
                {paymentMethodLabel[p.method]} · {paymentStatusLabel[p.status]} · {formatPrice(p.amount_cents)}
              </p>
            ))}
            {order.notes && <p className="text-sm"><span className="text-muted">Observações:</span> {order.notes}</p>}
          </Card>
          {showCustomer && (
            <Card className="space-y-1 p-5 text-[15px] sm:p-6">
              <h3 className="mb-2 font-semibold">Cliente</h3>
              <p>{order.customer_name}</p>
              <p className="text-muted">{order.customer_email}</p>
              <p className="text-muted">{formatPhone(order.customer_phone)}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
