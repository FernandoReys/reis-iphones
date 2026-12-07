"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Menu, MessageCircle, Search, X } from "lucide-react";
import { Suspense } from "react";
import { mainNav } from "./nav-links";
import { SearchBar } from "./search-bar";
import { whatsappLink } from "@/config/store";

export function MobileMenu({ categories }: { categories: { name: string; slug: string }[] }) {
  const [open, setOpen] = useState<null | "menu" | "search">(null);
  const pathname = usePathname();
  const wa = whatsappLink("Olá! Vim pelo site da Reis iPhones.");

  // Fecha o menu ao navegar (ajuste de estado durante a renderização, sem efeito).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // O header usa backdrop-filter, que prende elementos "fixed" dentro dele:
  // por isso o menu é renderizado direto no <body>.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen("search")}
        aria-label="Buscar"
        className="grid size-10 place-items-center rounded-full text-ink hover:bg-ink/5 lg:hidden"
      >
        <Search className="size-[21px]" strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={() => setOpen("menu")}
        aria-label="Abrir menu"
        aria-expanded={open === "menu"}
        className="grid size-10 place-items-center rounded-full text-ink hover:bg-ink/5 lg:hidden"
      >
        <Menu className="size-[22px]" strokeWidth={1.8} />
      </button>

      {mounted && createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button aria-label="Fechar" className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(null)} />
            {open === "search" ? (
              <motion.div
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -40, opacity: 0 }}
                className="absolute inset-x-0 top-0 rounded-b-3xl bg-white p-4 pt-[max(env(safe-area-inset-top),1rem)] shadow-lift"
              >
                <div className="flex items-center gap-2">
                  <Suspense>
                    <SearchBar className="flex-1" autoFocus onDone={() => setOpen(null)} />
                  </Suspense>
                  <button onClick={() => setOpen(null)} className="h-11 px-3 text-sm font-medium text-brand">
                    Cancelar
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <Link key={c.slug} href={`/produtos?categoria=${c.slug}`} className="rounded-full bg-ice px-3.5 py-2 text-sm text-ink">
                      {c.name}
                    </Link>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.nav
                aria-label="Menu principal"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 380, damping: 38 }}
                className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-white pt-[max(env(safe-area-inset-top),0.5rem)] shadow-lift"
              >
                <div className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm font-medium text-muted">Menu</span>
                  <button onClick={() => setOpen(null)} aria-label="Fechar menu" className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
                    <X className="size-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-3 pb-6">
                  {mainNav.map((item) => (
                    <Link key={item.href} href={item.href} className="flex items-center justify-between rounded-2xl px-3 py-3.5 text-[17px] font-medium text-ink active:bg-ice">
                      {item.label}
                      <ChevronRight className="size-4 text-muted" />
                    </Link>
                  ))}
                  <p className="mt-6 px-3 text-xs font-medium uppercase tracking-wider text-muted">Modelos</p>
                  {categories.map((c) => (
                    <Link key={c.slug} href={`/produtos?categoria=${c.slug}`} className="flex items-center justify-between rounded-2xl px-3 py-3 text-[15px] text-ink active:bg-ice">
                      {c.name}
                      <ChevronRight className="size-4 text-muted" />
                    </Link>
                  ))}
                </div>
                {wa && (
                  <div className="border-t border-line p-4 pb-safe">
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full bg-success text-sm font-medium text-white">
                      <MessageCircle className="size-4" /> Falar no WhatsApp
                    </a>
                  </div>
                )}
              </motion.nav>
            )}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </>
  );
}
