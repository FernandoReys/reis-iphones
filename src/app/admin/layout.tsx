import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoMark } from "@/components/layout/logo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel Reis iPhones" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold">Painel indisponível</h1>
        <p className="mt-3 text-muted">Configure o Supabase (veja o README) e promova seu usuário a administrador para acessar o painel.</p>
      </div>
    );
  }
  const user = await requireAdmin();
  return (
    <div className="min-h-dvh bg-ice lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 z-30 bg-ink px-3 py-3 lg:h-dvh lg:px-4 lg:py-6">
        <div className="mb-3 flex items-center gap-2.5 px-2 lg:mb-8">
          <LogoMark className="size-7 ring-1 ring-white/20 rounded-[9px]" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">Reis iPhones</p>
            <p className="text-xs text-white/50">Painel administrativo</p>
          </div>
          <p className="ml-auto truncate text-xs text-white/50 lg:hidden">{user.email}</p>
        </div>
        <AdminNav />
        <p className="absolute bottom-6 hidden max-w-[200px] truncate px-3 text-xs text-white/40 lg:block">{user.email}</p>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
