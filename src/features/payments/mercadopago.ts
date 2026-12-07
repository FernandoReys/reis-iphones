import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentStatus } from "@/types/order";

/**
 * Integração com o Mercado Pago (Checkout Pro), PREPARADA E DESLIGADA.
 * A loja recebe apenas presencialmente. Para ativar no futuro:
 *   MERCADOPAGO_ENABLED=true, MERCADOPAGO_ACCESS_TOKEN, MERCADOPAGO_WEBHOOK_SECRET
 *   e NEXT_PUBLIC_ONLINE_PAYMENTS_ENABLED=true (mostra a opção no checkout).
 * Regras: o pedido só é confirmado pelo webhook, depois de consultar o pagamento
 * na API com o token do vendedor. O retorno do navegador nunca aprova nada.
 * Dados de cartão nunca passam pelo nosso servidor (são digitados no Mercado Pago).
 */

const API = "https://api.mercadopago.com";

export function isMercadoPagoEnabled() {
  return process.env.MERCADOPAGO_ENABLED === "true" && Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);
}

function token() {
  const t = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!t) throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado.");
  return t;
}

export interface PreferenceInput {
  orderId: string;
  orderNumber: number;
  totalCents: number;
  payerEmail: string;
  siteUrl: string;
}

export async function createPreference(input: PreferenceInput): Promise<{ id: string; initPoint: string }> {
  const res = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": `pref-${input.orderId}`,
    },
    body: JSON.stringify({
      items: [
        {
          id: input.orderId,
          title: `Pedido #${input.orderNumber} - Reis iPhones`,
          quantity: 1,
          currency_id: "BRL",
          unit_price: Number((input.totalCents / 100).toFixed(2)),
        },
      ],
      payer: { email: input.payerEmail },
      external_reference: input.orderId,
      metadata: { order_id: input.orderId },
      notification_url: `${input.siteUrl}/api/webhooks/mercadopago`,
      back_urls: {
        success: `${input.siteUrl}/pedido/${input.orderId}`,
        pending: `${input.siteUrl}/pedido/${input.orderId}`,
        failure: `${input.siteUrl}/pedido/${input.orderId}`,
      },
      auto_return: "approved",
      // Pix e cartão, conforme habilitado na conta do vendedor. Sem boleto.
      payment_methods: { excluded_payment_types: [{ id: "ticket" }] },
      statement_descriptor: "REIS IPHONES",
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Mercado Pago recusou a preferência (${res.status}).`);
  const data = (await res.json()) as { id: string; init_point: string };
  return { id: data.id, initPoint: data.init_point };
}

export interface MercadoPagoPayment {
  id: number;
  status: string;
  status_detail: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
  payment_type_id: string;
  payment_method_id: string;
  date_approved: string | null;
}

export async function fetchPayment(paymentId: string): Promise<MercadoPagoPayment | null> {
  const res = await fetch(`${API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Falha ao consultar pagamento (${res.status}).`);
  return (await res.json()) as MercadoPagoPayment;
}

export function mapPaymentStatus(status: string): PaymentStatus {
  switch (status) {
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "refunded":
    case "charged_back":
      return "refunded";
    case "cancelled":
      return "canceled";
    default:
      return "pending"; // pending, in_process, authorized, in_mediation
  }
}

/**
 * Valida o cabeçalho x-signature ("ts=...,v1=...") do webhook do Mercado Pago.
 * Manifesto: "id:{data.id};request-id:{x-request-id};ts:{ts};" assinado com HMAC-SHA256.
 */
export function verifyWebhookSignature(params: {
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
  secret: string;
  toleranceSeconds?: number;
  now?: number;
}): boolean {
  const { signature, requestId, dataId, secret } = params;
  if (!signature || !dataId || !secret) return false;
  const parts = Object.fromEntries(
    signature.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]+$/i.test(v1)) return false;

  const tolerance = params.toleranceSeconds ?? 600;
  const tsNum = Number(ts.length > 10 ? Number(ts) / 1000 : ts);
  const now = (params.now ?? Date.now()) / 1000;
  if (!Number.isFinite(tsNum) || Math.abs(now - tsNum) > tolerance) return false;

  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifest = `id:${id};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;

  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
