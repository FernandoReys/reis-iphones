// Tabela de frete própria da loja (entrega com pagamento presencial no recebimento).
// Configure pelas variáveis de ambiente do servidor. Valores em centavos.
function parseRates(raw: string | undefined): Record<string, number> {
  if (!raw) return {};
  return Object.fromEntries(
    raw
      .split(",")
      .map((pair) => pair.split(":").map((s) => s.trim()))
      .filter(([uf, value]) => /^[A-Z]{2}$/.test(uf ?? "") && Number.isFinite(Number(value)))
      .map(([uf, value]) => [uf, Math.round(Number(value))]),
  );
}

export const shippingConfig = {
  /** Ex.: "SP:2990,RJ:4990". Estados fora da lista: somente retirada. */
  ratesByState: parseRates(process.env.SHIPPING_RATES_BY_STATE ?? "SP:2990"),
  /** Frete grátis a partir deste subtotal (0 desativa). */
  freeShippingFromCents: Number(process.env.SHIPPING_FREE_FROM_CENTS ?? 0),
  deliveryDays: process.env.SHIPPING_DELIVERY_DAYS ?? "1 a 3 dias úteis",
};
