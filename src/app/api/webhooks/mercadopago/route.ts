import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/admin";
import {
  fetchPayment,
  isMercadoPagoEnabled,
  mapPaymentStatus,
  verifyWebhookSignature,
} from "@/features/payments/mercadopago";

export const dynamic = "force-dynamic";

/**
 * Webhook do Mercado Pago. Fluxo seguro:
 * 1. valida a assinatura (x-signature) com MERCADOPAGO_WEBHOOK_SECRET;
 * 2. consulta o pagamento na API do Mercado Pago (fonte da verdade);
 * 3. aplica no banco via função transacional, que confere o valor do pedido.
 */
export async function POST(request: NextRequest) {
  if (!isMercadoPagoEnabled()) {
    return NextResponse.json({ ignored: "pagamentos online desativados" }, { status: 200 });
  }

  const url = request.nextUrl;
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {
    // alguns avisos chegam só pela query string
  }
  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const dataId = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");

  const valid = verifyWebhookSignature({
    signature: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId: url.searchParams.get("data.id") ?? dataId,
    secret: process.env.MERCADOPAGO_WEBHOOK_SECRET ?? "",
  });
  if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });

  if (type !== "payment" || !dataId) return NextResponse.json({ ignored: true });

  try {
    const payment = await fetchPayment(dataId);
    if (!payment || !payment.external_reference) return NextResponse.json({ ignored: true });
    if (payment.currency_id !== "BRL") return NextResponse.json({ error: "moeda inválida" }, { status: 422 });

    const { data, error } = await createServiceClient().rpc("apply_online_payment", {
      p_order_id: payment.external_reference,
      p_provider_payment_id: String(payment.id),
      p_status: mapPaymentStatus(payment.status),
      p_amount_cents: Math.round(payment.transaction_amount * 100),
      // Só metadados não sensíveis: nada de dados do cartão ou do pagador.
      p_payload: {
        status: payment.status,
        status_detail: payment.status_detail,
        payment_type_id: payment.payment_type_id,
        payment_method_id: payment.payment_method_id,
        date_approved: payment.date_approved,
      },
    });
    if (error) throw error;
    return NextResponse.json({ result: data });
  } catch (err) {
    console.error("[webhook mercadopago]", err instanceof Error ? err.message : err);
    // 500 faz o Mercado Pago reenviar o aviso mais tarde.
    return NextResponse.json({ error: "falha ao processar" }, { status: 500 });
  }
}
