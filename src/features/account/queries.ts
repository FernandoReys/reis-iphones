import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderDetail } from "@/types/order";

/** Pedido do usuário logado. RLS garante que só o dono (ou admin) consegue ler. */
export async function getOrderDetail(orderId: string): Promise<OrderDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, items:order_items(*), history:order_status_history(id,status,note,created_at), payments(id,provider,method,status,amount_cents,created_at)")
    .eq("id", orderId)
    .maybeSingle();
  if (!data) return null;
  const order = data as OrderDetail;
  order.history = [...(order.history ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return order;
}

export async function getMyOrders(userId: string): Promise<(Order & { items: { quantity: number; product_name: string }[] })[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, items:order_items(quantity, product_name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as (Order & { items: { quantity: number; product_name: string }[] })[];
}
