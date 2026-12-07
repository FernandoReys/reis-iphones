"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingBag, UserRound } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { cn } from "@/utils/cn";

const tabs = [
  { href: "/", label: "Início", icon: Home, match: (p: string) => p === "/" },
  { href: "/produtos", label: "iPhones", icon: LayoutGrid, match: (p: string) => p.startsWith("/produtos") },
  { href: "/carrinho", label: "Carrinho", icon: ShoppingBag, match: (p: string) => p.startsWith("/carrinho") || p.startsWith("/checkout") },
  { href: "/conta", label: "Conta", icon: UserRound, match: (p: string) => p.startsWith("/conta") || p.startsWith("/entrar") },
];

/** Navegação inferior exclusiva do celular, ao alcance do polegar. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { count } = useCart();
  if (pathname.startsWith("/admin") || pathname.startsWith("/produtos/")) return null;

  return (
    <nav
      aria-label="Navegação rápida"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/90 pb-safe backdrop-blur-xl lg:hidden"
    >
      <div className="grid grid-cols-4">
        {tabs.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-1 pt-2.5 text-[11px] font-medium", active ? "text-brand" : "text-muted")}
            >
              <Icon className="size-[22px]" strokeWidth={active ? 2.1 : 1.8} />
              {label}
              {href === "/carrinho" && count > 0 && (
                <span className="absolute left-1/2 top-1.5 ml-2 grid min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[10px] leading-4.5 text-white">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
