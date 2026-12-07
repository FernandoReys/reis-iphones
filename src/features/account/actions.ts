"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { addressFormSchema, profileSchema, type AddressFormInput, type ProfileInput } from "./schemas";

const unauth = { ok: false as const, error: "Sua sessão expirou. Entre novamente." };

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return unauth;
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone || null, cpf: parsed.data.cpf || null })
    .eq("id", user.id);
  if (error) return { ok: false, error: "Não foi possível salvar agora." };
  revalidatePath("/conta");
  return { ok: true };
}

export async function saveAddress(input: AddressFormInput, id?: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return unauth;
  const parsed = addressFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { isDefault, ...a } = parsed.data;

  const supabase = await createClient();
  if (isDefault) await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  const row = { ...a, complement: a.complement || null, is_default: !!isDefault, user_id: user.id };
  const { error } = id
    ? await supabase.from("addresses").update(row).eq("id", id).eq("user_id", user.id)
    : await supabase.from("addresses").insert(row);
  if (error) return { ok: false, error: "Não foi possível salvar o endereço." };
  revalidatePath("/conta/enderecos");
  return { ok: true };
}

export async function deleteAddress(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return unauth;
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Endereço inválido." };
  const supabase = await createClient();
  const { error } = await supabase.from("addresses").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Não foi possível excluir." };
  revalidatePath("/conta/enderecos");
  return { ok: true };
}

export async function setDefaultAddress(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return unauth;
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Endereço inválido." };
  const supabase = await createClient();
  await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Não foi possível alterar." };
  revalidatePath("/conta/enderecos");
  return { ok: true };
}
