import { z } from "zod";
import { addressSchema, isValidCpf, phoneSchema } from "@/features/checkout/schema";
import { onlyDigits } from "@/utils/format";

const password = z
  .string()
  .min(8, "Use pelo menos 8 caracteres.")
  .max(72)
  .regex(/[A-Za-z]/, "Inclua ao menos uma letra.")
  .regex(/\d/, "Inclua ao menos um número.");

export const signInSchema = z.object({
  email: z.email("Digite um e-mail válido."),
  password: z.string().min(1, "Digite sua senha."),
});

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(3, "Informe seu nome completo.").max(120),
    email: z.email("Digite um e-mail válido."),
    password,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "As senhas não conferem." });

export const forgotSchema = z.object({ email: z.email("Digite um e-mail válido.") });

export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "As senhas não conferem." });

export const profileSchema = z.object({
  fullName: z.string().trim().min(3, "Informe seu nome completo.").max(120),
  phone: phoneSchema.or(z.literal("").transform(() => "")),
  cpf: z
    .string()
    .transform(onlyDigits)
    .refine((v) => v === "" || isValidCpf(v), "CPF inválido."),
});

export const addressFormSchema = addressSchema.extend({
  label: z.string().trim().min(1, "Dê um nome ao endereço.").max(30),
  isDefault: z.boolean().optional(),
});

export type SignInInput = z.input<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type ForgotInput = z.input<typeof forgotSchema>;
export type ResetInput = z.input<typeof resetSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type AddressFormInput = z.input<typeof addressFormSchema>;
