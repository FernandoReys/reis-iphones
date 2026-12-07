import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { CouponManager, type CouponRow } from "@/components/admin/coupon-manager";

export const metadata = { title: "Cupons" };

export default async function CouponsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
  return (
    <>
      <PageHeader title="Cupons" description="O desconto é recalculado no servidor no momento da reserva." />
      <CouponManager coupons={(data ?? []) as CouponRow[]} />
    </>
  );
}
