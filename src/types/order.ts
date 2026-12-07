export type OrderStatus = "pending" | "confirmed" | "ready_for_pickup" | "shipped" | "delivered" | "canceled";
export type PaymentStatus = "pending" | "approved" | "rejected" | "refunded" | "canceled";
export type PaymentMethod = "pix_in_store" | "card_in_store" | "cash_in_store" | "mercadopago";
export type FulfillmentMethod = "pickup" | "delivery";

export interface ShippingAddress {
  recipient: string;
  cep: string;
  street: string;
  number: string;
  complement?: string | null;
  district: string;
  city: string;
  state: string;
}

export interface Address extends ShippingAddress {
  id: string;
  label: string;
  is_default: boolean;
}

export interface OrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  variant_label: string;
  sku: string;
  unit_price_cents: number;
  quantity: number;
  total_cents: number;
}

export interface OrderHistoryEntry {
  id: string;
  status: OrderStatus;
  note: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  provider: "in_store" | "mercadopago";
  method: PaymentMethod;
  status: PaymentStatus;
  amount_cents: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: number;
  user_id: string | null;
  status: OrderStatus;
  fulfillment_method: FulfillmentMethod;
  payment_method: PaymentMethod;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  coupon_code: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: ShippingAddress | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderDetail extends Order {
  items: OrderItem[];
  history: OrderHistoryEntry[];
  payments: Payment[];
}
