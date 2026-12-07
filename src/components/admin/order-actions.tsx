"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { registerInStorePayment, updateOrderStatus } from "@/features/admin/actions";
import type { FulfillmentMethod, OrderStatus, PaymentMethod } from "@/types/order";
import { orderStatusLabel, paymentMethodLabel } from "@/lib/labels";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";

export function OrderActions({ orderId, status, fulfillment }: { orderId: string; status: OrderStatus; fulfillment: FulfillmentMethod }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [method, setMethod] = useState<PaymentMethod>("pix_in_store");
  const [note, setNote] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Erro");
      else setNote("");
      router.refresh();
    });

  if (status === "canceled" || status === "delivered") {
    return <Card className="p-5 text-sm text-muted">Pedido finalizado. Nenhuma ação disponível.</Card>;
  }

  const next: OrderStatus[] =
    status === "pending" ? [] : fulfillment === "pickup" ? ["ready_for_pickup", "delivered"] : ["shipped", "delivered"];

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <h3 className="font-semibold">Ações</h3>
      {error && <Alert tone="error">{error}</Alert>}

      {status === "pending" && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Recebeu o pagamento presencialmente? Registre para confirmar o pedido.</p>
          <div className="flex gap-2">
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} aria-label="Forma de pagamento recebida">
              {(["pix_in_store", "card_in_store", "cash_in_store"] as const).map((m) => <option key={m} value={m}>{paymentMethodLabel[m]}</option>)}
            </Select>
            <Button variant="success" className="h-12" loading={pending} onClick={() => run(() => registerInStorePayment(orderId, method))}>Registrar</Button>
          </div>
        </div>
      )}

      {next.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Atualizar andamento</p>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Observação para o histórico (opcional)" maxLength={300} />
          <div className="flex flex-wrap gap-2">
            {next.filter((s) => s !== status).map((s) => (
              <Button key={s} variant="dark" size="sm" disabled={pending} onClick={() => run(() => updateOrderStatus(orderId, s, note))}>
                Marcar como “{s === "delivered" && fulfillment === "pickup" ? "Retirado" : orderStatusLabel[s]}”
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-line pt-4">
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          disabled={pending}
          onClick={() => window.confirm("Cancelar este pedido? O estoque será devolvido.") && run(() => updateOrderStatus(orderId, "canceled", note || "Cancelado pela loja."))}
        >
          Cancelar pedido e devolver estoque
        </Button>
      </div>
    </Card>
  );
}
