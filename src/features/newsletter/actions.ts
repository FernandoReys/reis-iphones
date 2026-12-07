"use server";

import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { ActionResult } from "@/types/actions";

const schema = z.object({ email: z.email("Digite um e-mail válido.").max(254) });

export async function subscribeNewsletter(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({ email: String(formData.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "E-mail inválido." };
  if (!isSupabaseConfigured()) return { ok: false, error: "A newsletter será ativada quando a loja estiver conectada ao banco." };

  const { error } = await createPublicClient().from("newsletter_subscribers").insert({ email: parsed.data.email });
  if (error && error.code !== "23505") return { ok: false, error: "Não foi possível concluir agora. Tente novamente." };
  return { ok: true };
}
