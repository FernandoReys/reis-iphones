"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/hooks/use-cart";
import { cn } from "@/utils/cn";

export function CartButton({ className }: { className?: string }) {
  const { count } = useCart();
  return (
    <Link
      href="/carrinho"
      aria-label={count ? `Carrinho com ${count} ${count === 1 ? "item" : "itens"}` : "Carrinho vazio"}
      className={cn("relative grid size-10 place-items-center rounded-full text-ink transition hover:bg-ink/5", className)}
    >
      <ShoppingBag className="size-[21px]" strokeWidth={1.8} />
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-semibold leading-5 text-white"
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
