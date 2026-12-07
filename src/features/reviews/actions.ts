"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";

const schema = z.object({
  productId: z.uuid(),
  productSlug: z.string().max(120),
  rating: z.coerce.number().int().min(1, "Escolha de 1 a 5 estrelas.").max(5),
  title: z.string().trim().max(80).optional(),
  comment: z.string().trim().min(10, "Conte um pouco mais (mínimo de 10 caracteres).").max(1000),
});

export async function submitReview(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Entre na sua conta para avaliar." };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({
    product_id: parsed.data.productId,
    user_id: user.id,
    rating: parsed.data.rating,
    title: parsed.data.title || null,
    comment: parsed.data.comment,
    author_name: (user.fullName || "Cliente").split(" ").slice(0, 2).join(" "),
  });

  if (error) {
    if (error.code === "23505") return { ok: false, error: "Você já avaliou este produto." };
    if (error.code === "42501") return { ok: false, error: "Somente clientes com compra confirmada deste produto podem avaliar." };
    return { ok: false, error: "Não foi possível enviar sua avaliação agora." };
  }
  revalidatePath(`/produtos/${parsed.data.productSlug}`);
  revalidatePath("/");
  return { ok: true };
}
