import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AddressManager } from "@/components/account/address-manager";
import type { Address } from "@/types/order";

export const metadata: Metadata = { title: "Endereços", robots: { index: false } };

export default async function AddressesPage() {
  const user = await requireUser("/conta/enderecos");
  const supabase = await createClient();
  const { data } = await supabase.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at");
  return (
    <div>
      <h2 className="mb-5 text-xl font-semibold">Endereços</h2>
      <AddressManager addresses={(data ?? []) as Address[]} />
    </div>
  );
}
