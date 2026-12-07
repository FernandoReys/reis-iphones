import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/env";

/**
 * Cliente com a service_role: ignora RLS. Use SOMENTE no servidor, para operações
 * que o banco restringe ao servidor (criar pedido, confirmar pagamento).
 * A chave nunca usa prefixo NEXT_PUBLIC_, então não chega ao navegador.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.");
  }
  return createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
