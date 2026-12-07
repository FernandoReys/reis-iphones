import type { ConservationGrade, ProductCondition } from "@/types/catalog";
import type { FulfillmentMethod, OrderStatus, PaymentMethod, PaymentStatus } from "@/types/order";

export const conditionLabel: Record<ProductCondition, string> = { new: "Novo", used: "Seminovo" };

export const conservationLabel: Record<ConservationGrade, string> = {
  excellent: "Excelente",
  very_good: "Muito bom",
  good: "Bom",
};

export const conservationDescription: Record<ConservationGrade, string> = {
  excellent: "Sem marcas de uso visíveis.",
  very_good: "Marcas leves, visíveis só de perto.",
  good: "Marcas de uso visíveis, sem afetar o funcionamento.",
};

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: "Aguardando pagamento",
  confirmed: "Pagamento confirmado",
  ready_for_pickup: "Pronto para retirada",
  shipped: "Saiu para entrega",
  delivered: "Entregue",
  canceled: "Cancelado",
};

export const orderStatusTone: Record<OrderStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "warning",
  confirmed: "info",
  ready_for_pickup: "info",
  shipped: "info",
  delivered: "success",
  canceled: "danger",
};

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  pix_in_store: "Pix na loja",
  card_in_store: "Cartão na loja",
  cash_in_store: "Dinheiro na loja",
  mercadopago: "Mercado Pago (online)",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Recusado",
  refunded: "Estornado",
  canceled: "Cancelado",
};

export const fulfillmentLabel: Record<FulfillmentMethod, string> = {
  pickup: "Retirada na loja",
  delivery: "Entrega",
};
