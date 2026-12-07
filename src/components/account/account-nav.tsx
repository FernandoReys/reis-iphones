"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { signOut } from "@/features/account/auth-actions";
import { cn } from "@/utils/cn";

const items = [
  { href: "/conta", label: "Dados pessoais", icon: UserRound },
  { href: "/conta/pedidos", label: "Meus pedidos", icon: Package },
  { href: "/conta/enderecos", label: "Endereços", icon: MapPin },
];

export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Minha conta" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/conta" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium transition lg:rounded-2xl",
              active ? "bg-ink text-white" : "bg-white text-ink hover:bg-white/70 lg:bg-transparent lg:hover:bg-white",
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
      {isAdmin && (
        <Link href="/admin" className="flex shrink-0 items-center gap-2.5 rounded-full bg-brand-soft px-4 py-2.5 text-sm font-medium text-brand lg:rounded-2xl">
          <LayoutDashboard className="size-4" /> Painel da loja
        </Link>
      )}
      <form action={signOut} className="shrink-0">
        <button className="flex w-full items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-muted transition hover:text-danger lg:rounded-2xl">
          <LogOut className="size-4" /> Sair
        </button>
      </form>
    </nav>
  );
}
