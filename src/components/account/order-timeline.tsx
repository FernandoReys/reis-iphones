import { Check, Circle, X } from "lucide-react";
import type { OrderDetail, OrderStatus } from "@/types/order";
import { orderStatusLabel } from "@/lib/labels";
import { formatDate } from "@/utils/format";
import { cn } from "@/utils/cn";

const flowPickup: OrderStatus[] = ["pending", "confirmed", "ready_for_pickup", "delivered"];
const flowDelivery: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

export function OrderTimeline({ order }: { order: OrderDetail }) {
  if (order.status === "canceled") {
    const when = order.history.find((h) => h.status === "canceled");
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm">
        <X className="size-5 text-danger" /> Pedido cancelado{when ? ` em ${formatDate(when.created_at, true)}` : ""}.
        {when?.note && <span className="text-muted">{when.note}</span>}
      </div>
    );
  }
  const flow = order.fulfillment_method === "pickup" ? flowPickup : flowDelivery;
  const currentIndex = flow.indexOf(order.status);
  return (
    <ol className="grid gap-4 sm:grid-cols-4">
      {flow.map((status, i) => {
        const done = i <= currentIndex;
        const entry = [...order.history].reverse().find((h) => h.status === status);
        const label = status === "delivered" && order.fulfillment_method === "pickup" ? "Retirado" : orderStatusLabel[status];
        return (
          <li key={status} className="flex gap-3 sm:flex-col">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", done ? "bg-success text-white" : "bg-ice text-muted")}>
              {done ? <Check className="size-4" /> : <Circle className="size-3" />}
            </span>
            <span>
              <span className={cn("block text-sm font-medium", !done && "text-muted")}>{label}</span>
              {entry && <span className="text-xs text-muted">{formatDate(entry.created_at, true)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
