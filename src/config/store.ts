// Dados públicos da loja. Ajuste pelas variáveis NEXT_PUBLIC_* na Vercel.
export const storeConfig = {
  name: "Reis iPhones",
  shortName: "Reis",
  tagline: "iPhones novos e seminovos com garantia e atendimento de verdade.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  whatsapp: (process.env.NEXT_PUBLIC_STORE_WHATSAPP ?? "").replace(/\D/g, ""),
  email: process.env.NEXT_PUBLIC_STORE_EMAIL ?? "",
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS ?? "",
  hours: process.env.NEXT_PUBLIC_STORE_HOURS ?? "",
  cnpj: process.env.NEXT_PUBLIC_STORE_CNPJ ?? "",
  instagram: process.env.NEXT_PUBLIC_STORE_INSTAGRAM ?? "",
  /** Parcelamento no cartão (na loja). */
  installments: {
    max: Number(process.env.NEXT_PUBLIC_MAX_INSTALLMENTS ?? 12),
    interestFree: Number(process.env.NEXT_PUBLIC_INTEREST_FREE_INSTALLMENTS ?? 10),
    minInstallmentCents: 10000,
  },
  /** Pagamento online fica desligado: a loja recebe apenas presencialmente. */
  onlinePaymentsEnabled: process.env.NEXT_PUBLIC_ONLINE_PAYMENTS_ENABLED === "true",
} as const;

export function whatsappLink(message?: string) {
  if (!storeConfig.whatsapp) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${storeConfig.whatsapp}${text}`;
}
