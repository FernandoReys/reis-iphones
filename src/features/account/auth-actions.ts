"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { storeConfig } from "@/config/store";
import type { ActionResult } from "@/types/actions";
import { safeNext } from "@/utils/safe-redirect";
import {
  forgotSchema,
  resetSchema,
  signInSchema,
  signUpSchema,
  type ForgotInput,
  type ResetInput,
  type SignInInput,
  type SignUpInput,
} from "./schemas";

const notConfigured = { ok: false as const, error: "Login indisponível no modo demonstração (Supabase não configurado)." };

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return storeConfig.url;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : storeConfig.url;
}

export async function signIn(input: SignInInput, next?: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return notConfigured;
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return { ok: false, error: "Confirme seu e-mail pelo link que enviamos antes de entrar." };
    return { ok: false, error: "E-mail ou senha incorretos." };
  }
  redirect(safeNext(next));
}

export async function signUp(input: SignUpInput, next?: string): Promise<ActionResult<{ needsConfirmation: boolean }>> {
  if (!isSupabaseConfigured()) return notConfigured;
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${await siteUrl()}/auth/confirm?next=${encodeURIComponent(safeNext(next))}`,
    },
  });
  if (error) {
    if (error.code === "weak_password") return { ok: false, error: "Escolha uma senha mais forte." };
    if (error.code === "user_already_exists") return { ok: false, error: "Já existe uma conta com este e-mail." };
    return { ok: false, error: "Não foi possível criar a conta agora." };
  }
  if (data.session) redirect(safeNext(next));
  return { ok: true, data: { needsConfirmation: true } };
}

export async function requestPasswordReset(input: ForgotInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return notConfigured;
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Digite um e-mail válido." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/confirm?next=/redefinir-senha`,
  });
  // Resposta igual exista ou não a conta, para não revelar e-mails cadastrados.
  return { ok: true };
}

export async function updatePassword(input: ResetInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return notConfigured;
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { ok: false, error: "A nova senha deve ser diferente da atual." };
    return { ok: false, error: "O link expirou. Peça um novo e-mail de recuperação." };
  }
  redirect("/conta?senha=ok");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
