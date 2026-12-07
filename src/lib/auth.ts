import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
}

/** Usuário atual validado pelo servidor de Auth (nunca confia só no cookie). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const [{ data: profile }, { data: isAdmin }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle(),
    supabase.rpc("is_admin"),
  ]);

  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName: profile?.full_name ?? "",
    isAdmin: isAdmin === true,
  };
});

export async function requireUser(next = "/conta") {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/admin");
  if (!user.isAdmin) redirect("/");
  return user;
}
