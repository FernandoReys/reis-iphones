import { shippingConfig } from "@/config/shipping";

export interface CepInfo {
  cep: string;
  street: string;
  district: string;
  city: string;
  state: string;
}

export interface ShippingQuote {
  available: boolean;
  cents: number;
  days: string;
  message?: string;
}

export function quoteShipping(state: string, subtotalCents: number, cfg = shippingConfig): ShippingQuote {
  const rate = cfg.ratesByState[state.toUpperCase()];
  if (rate === undefined) {
    return {
      available: false,
      cents: 0,
      days: "",
      message: "Ainda não entregamos nesta região. Escolha a retirada na loja.",
    };
  }
  const free = cfg.freeShippingFromCents > 0 && subtotalCents >= cfg.freeShippingFromCents;
  return { available: true, cents: free ? 0 : rate, days: cfg.deliveryDays };
}

/** Consulta o CEP no ViaCEP (serviço público e gratuito). */
export async function lookupCep(rawCep: string): Promise<CepInfo | null> {
  const cep = rawCep.replace(/\D/g, "");
  if (!/^\d{8}$/.test(cep)) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, string | boolean>;
    if (data.erro) return null;
    return {
      cep,
      street: String(data.logradouro ?? ""),
      district: String(data.bairro ?? ""),
      city: String(data.localidade ?? ""),
      state: String(data.uf ?? "").toUpperCase(),
    };
  } catch {
    return null;
  }
}
