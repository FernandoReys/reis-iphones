"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface ClientSession {
  status: "loading" | "anonymous" | "authenticated";
  userId: string | null;
  email: string | null;
}

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Estado de login no navegador, apenas para a interface. Autorização real acontece no servidor. */
export function useSession(): ClientSession {
  const [session, setSession] = useState<ClientSession>({
    status: configured ? "loading" : "anonymous",
    userId: null,
    email: null,
  });

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    const apply = (user: { id: string; email?: string } | null | undefined) =>
      setSession(
        user
          ? { status: "authenticated", userId: user.id, email: user.email ?? null }
          : { status: "anonymous", userId: null, email: null },
      );
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => apply(s?.user));
    return () => data.subscription.unsubscribe();
  }, []);

  return session;
}
