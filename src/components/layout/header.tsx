import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "@/features/catalog/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { Logo } from "./logo";
import { SearchBar } from "./search-bar";
import { CartButton } from "./cart-button";
import { AccountButton } from "./account-button";
import { MobileMenu } from "./mobile-menu";
import { mainNav } from "./nav-links";

export async function Header() {
  const categories = await getCategories();
  return (
    <>
      {!isSupabaseConfigured() && (
        <div className="bg-ink px-4 py-2 text-center text-xs text-white/80">
          Modo demonstração: catálogo de exemplo. Configure o Supabase para receber reservas reais.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
        <div className="container-page flex h-16 items-center gap-4">
          <Logo />
          <Suspense fallback={<div className="hidden flex-1 lg:block" />}>
            <SearchBar className="mx-auto hidden w-full max-w-md flex-1 lg:block" />
          </Suspense>
          <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
            <MobileMenu categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} />
            <AccountButton className="hidden lg:grid" />
            <CartButton />
          </div>
        </div>
        <nav aria-label="Categorias" className="hidden border-t border-line/60 lg:block">
          <div className="container-page flex h-11 items-center gap-7 text-sm">
            {mainNav.map((item) => (
              <Link key={item.href} href={item.href} className="text-muted transition hover:text-ink">
                {item.label}
              </Link>
            ))}
            <span className="h-4 w-px bg-line" aria-hidden />
            {categories.map((c) => (
              <Link key={c.slug} href={`/produtos?categoria=${c.slug}`} className="text-muted transition hover:text-ink">
                {c.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
