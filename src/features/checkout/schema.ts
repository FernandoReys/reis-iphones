import { z } from "zod";
import { onlyDigits } from "@/utils/format";

export const UF = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
] as const;

export function isValidCpf(value: string) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export const phoneSchema = z
  .string()
  .transform(onlyDigits)
  .refine((v) => /^\d{10,11}$/.test(v), "Informe um telefone com DDD.");

export const cepSchema = z
  .string()
  .transform(onlyDigits)
  .refine((v) => /^\d{8}$/.test(v), "CEP deve ter 8 números.");

export const addressSchema = z.object({
  recipient: z.string().trim().min(2, "Informe quem vai receber.").max(120),
  cep: cepSchema,
  street: z.string().trim().min(2, "Informe a rua.").max(160),
  number: z.string().trim().min(1, "Informe o número.").max(20),
  complement: z.string().trim().max(80).optional().or(z.literal("")),
  district: z.string().trim().min(2, "Informe o bairro.").max(80),
  city: z.string().trim().min(2, "Informe a cidade.").max(80),
  state: z.enum(UF, { error: "Selecione o estado." }),
});

export const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(3, "Informe seu nome completo.").max(120),
    customerPhone: phoneSchema,
    fulfillment: z.enum(["pickup", "delivery"]),
    paymentMethod: z.enum(["pix_in_store", "card_in_store", "cash_in_store", "mercadopago"]),
    address: addressSchema.optional(),
    saveAddress: z.boolean().optional(),
    couponCode: z.string().trim().max(30).optional().or(z.literal("")),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
    acceptTerms: z.literal(true, { error: "Aceite os termos para continuar." }),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillment === "delivery" && !data.address) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Informe o endereço de entrega." });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;
