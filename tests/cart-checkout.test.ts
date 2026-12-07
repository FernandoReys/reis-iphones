import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { computeTotals, normalizeLines } from "@/features/cart/totals";
import { quoteShipping } from "@/features/checkout/shipping";
import { checkoutSchema, isValidCpf } from "@/features/checkout/schema";
import { buildOrderWhatsappMessage } from "@/features/checkout/whatsapp";
import { verifyWebhookSignature, mapPaymentStatus } from "@/features/payments/mercadopago";
import { productSchema } from "@/features/admin/schemas";
import { safeNext } from "@/utils/safe-redirect";
import type { Order } from "@/types/order";

describe("carrinho", () => {
  it("calcula totais e limita desconto ao subtotal", () => {
    expect(computeTotals([{ unitPriceCents: 1000, quantity: 2 }], 500, 300)).toEqual({ subtotalCents: 2000, discountCents: 500, shippingCents: 300, totalCents: 1800 });
    expect(computeTotals([{ unitPriceCents: 1000, quantity: 1 }], 5000).totalCents).toBe(0);
  });

  it("ignora itens indisponíveis no subtotal", () => {
    expect(computeTotals([{ unitPriceCents: 1000, quantity: 1, available: false }, { unitPriceCents: 500, quantity: 1 }]).subtotalCents).toBe(500);
  });

  it("normaliza linhas repetidas e quantidades absurdas", () => {
    expect(normalizeLines([{ variantId: "a", quantity: 4 }, { variantId: "a", quantity: 9 }, { variantId: "b", quantity: -3 }, { variantId: "c", quantity: 2.7 }])).toEqual([
      { variantId: "a", quantity: 10 },
      { variantId: "c", quantity: 2 },
    ]);
  });
});

describe("frete", () => {
  const cfg = { ratesByState: { SP: 2990 }, freeShippingFromCents: 500000, deliveryDays: "1 a 3 dias úteis" };
  it("cobra a tabela do estado e libera frete grátis acima do limite", () => {
    expect(quoteShipping("sp", 100000, cfg)).toMatchObject({ available: true, cents: 2990 });
    expect(quoteShipping("SP", 600000, cfg)).toMatchObject({ available: true, cents: 0 });
  });
  it("estado fora da tabela só permite retirada", () => {
    expect(quoteShipping("BA", 100000, cfg).available).toBe(false);
  });
});

describe("checkout", () => {
  const base = { customerName: "Maria Silva", customerPhone: "(11) 98888-7777", fulfillment: "pickup", paymentMethod: "pix_in_store", acceptTerms: true } as const;

  it("aceita retirada sem endereço e normaliza telefone", () => {
    const r = checkoutSchema.safeParse(base);
    expect(r.success && r.data.customerPhone).toBe("11988887777");
  });

  it("exige endereço para entrega e aceite dos termos", () => {
    expect(checkoutSchema.safeParse({ ...base, fulfillment: "delivery" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false);
  });

  it("valida CPF", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("123.456.789-00")).toBe(false);
  });

  it("mensagem do WhatsApp traz o resumo sem e-mail", () => {
    const order = { order_number: 1001, discount_cents: 0, coupon_code: null, fulfillment_method: "pickup", shipping_cents: 0, total_cents: 559900, shipping_address: null, payment_method: "pix_in_store", customer_name: "Maria", customer_email: "maria@x.com" } as unknown as Order;
    const msg = buildOrderWhatsappMessage(order, [{ product_name: "iPhone 16", variant_label: "Preto · 128 GB · Novo", quantity: 1, total_cents: 559900 }]);
    expect(msg).toContain("#1001");
    expect(msg).toContain("Retirada na loja");
    expect(msg).toContain("Pix na loja");
    expect(msg).not.toContain("maria@x.com");
  });
});

describe("redirecionamento seguro", () => {
  it("só aceita caminhos internos", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("//evil.com")).toBe("/conta");
    expect(safeNext("https://evil.com")).toBe("/conta");
    expect(safeNext("/\\evil.com")).toBe("/conta");
  });
});

describe("webhook do Mercado Pago", () => {
  const secret = "segredo-teste";
  const now = 1_765_000_000_000;
  const ts = String(Math.floor(now / 1000));
  const sign = (id: string, req: string) =>
    createHmac("sha256", secret).update(`id:${id};request-id:${req};ts:${ts};`).digest("hex");

  it("aceita assinatura válida", () => {
    const v1 = sign("123456", "req-1");
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "123456", secret, now })).toBe(true);
  });

  it("rejeita assinatura adulterada, segredo errado ou aviso antigo", () => {
    const v1 = sign("123456", "req-1");
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "999", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "123456", secret: "outro", now })).toBe(false);
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "123456", secret, now: now + 3_600_000 })).toBe(false);
    expect(verifyWebhookSignature({ signature: null, requestId: "req-1", dataId: "123456", secret, now })).toBe(false);
  });

  it("mapeia status sem aprovar nada por padrão", () => {
    expect(mapPaymentStatus("approved")).toBe("approved");
    expect(mapPaymentStatus("in_process")).toBe("pending");
    expect(mapPaymentStatus("qualquer")).toBe("pending");
  });
});

describe("cadastro de produto (admin)", () => {
  const product = {
    name: "iPhone 16", slug: "iphone-16", model: "iPhone 16", category_id: "", description: "", status: "active", art_style: "standard",
    is_featured: false, is_new_release: false, is_on_sale: false, seo_title: "", seo_description: "", specs: [],
    variants: [{ id: "", sku: "RI-16-128-PRETO-N", color_name: "Preto", color_hex: "#000000", storage_gb: "128", condition: "new", conservation: "", battery_health: "", price: "5999.90", promo_price: "", stock: "3", warranty_months: "12", is_active: true }],
  };

  it("converte reais para centavos", () => {
    const r = productSchema.parse(product);
    expect(r.variants[0].price).toBe(599990);
    expect(r.variants[0].promo_price).toBeNull();
    expect(r.category_id).toBeNull();
  });

  it("recusa promoção maior que o preço e seminovo sem conservação", () => {
    expect(productSchema.safeParse({ ...product, variants: [{ ...product.variants[0], promo_price: "7000" }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, variants: [{ ...product.variants[0], condition: "used" }] }).success).toBe(false);
  });

  it("recusa SKU repetido", () => {
    const v = product.variants[0];
    expect(productSchema.safeParse({ ...product, variants: [v, { ...v, color_name: "Branco" }] }).success).toBe(false);
  });
});
