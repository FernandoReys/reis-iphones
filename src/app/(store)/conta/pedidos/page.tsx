import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMyOrders } from "@/features/account/queries";
import { orderStatusLabel, orderStatusTone, fulfillmentLabel } from "@/lib/labels";
import { formatDate, formatPrice } from "@/utils/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Meus pedidos", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/conta/pedidos");
  const orders = await getMyOrders(user.id);
  if (!orders.length) {
    return <EmptyState icon={<Package className="size-6" />} title="Você ainda não fez reservas" description="Quando reservar um iPhone, ele aparece aqui com o status atualizado." action={<ButtonLink href="/produtos">Ver iPhones</ButtonLink>} />;
  }
  return (
    <div>
      <h2 className="mb-5 text-xl font-semibold">Meus pedidos</h2>
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/conta/pedidos/${o.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-soft transition hover:shadow-lift">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">#{o.order_number}</span>
                  <Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge>
                </div>
                <p className="mt-1 truncate text-sm text-muted">{o.items.map((i) => `${i.quantity}x ${i.product_name}`).join(", ")}</p>
                <p className="mt-1 text-xs text-muted">{formatDate(o.created_at)} · {fulfillmentLabel[o.fulfillment_method]}</p>
              </div>
              <span className="font-semibold tabular-nums">{formatPrice(o.total_cents)}</span>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
