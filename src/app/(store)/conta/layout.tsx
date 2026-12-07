import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/account/account-nav";

// Depende da sessão do usuário: sempre renderizado no servidor a cada acesso.
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/conta");
  return (
    <div className="container-page pt-8 sm:pt-12">
      <p className="text-sm text-muted">Olá{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}</p>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight sm:text-4xl">Minha conta</h1>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-10">
        <aside><AccountNav isAdmin={user.isAdmin} /></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
