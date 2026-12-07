import type { Order, OrderItem } from "@/types/order";
import { fulfillmentLabel, paymentMethodLabel } from "@/lib/labels";
import { formatPrice } from "@/utils/format";

/** Texto enviado ao WhatsApp da loja para confirmar a reserva. Sem dados sensíveis (CPF, e-mail). */
export function buildOrderWhatsappMessage(order: Order, items: Pick<OrderItem, "product_name" | "variant_label" | "quantity" | "total_cents">[]) {
  const lines = [
    `Olá! Acabei de fazer a reserva #${order.order_number} no site da Reis iPhones.`,
    "",
    ...items.map((i) => `• ${i.quantity}x ${i.product_name} (${i.variant_label}): ${formatPrice(i.total_cents)}`),
    "",
    order.discount_cents > 0 ? `Desconto${order.coupon_code ? ` (${order.coupon_code})` : ""}: -${formatPrice(order.discount_cents)}` : null,
    order.fulfillment_method === "delivery" ? `Frete: ${order.shipping_cents ? formatPrice(order.shipping_cents) : "grátis"}` : null,
    `Total: ${formatPrice(order.total_cents)}`,
    `Recebimento: ${fulfillmentLabel[order.fulfillment_method]}`,
    order.shipping_address
      ? `Endereço: ${order.shipping_address.street}, ${order.shipping_address.number} - ${order.shipping_address.district}, ${order.shipping_address.city}/${order.shipping_address.state}`
      : null,
    `Pagamento: ${paymentMethodLabel[order.payment_method]}`,
    `Nome: ${order.customer_name}`,
    "",
    "Pode confirmar a reserva, por favor?",
  ];
  return lines.filter((l) => l !== null).join("\n");
}
