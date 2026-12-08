"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ShieldCheck, Store, MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export function Hero({ headline }: { headline: { name: string; slug: string } | null }) {
  const reduce = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-ice">
      {/* Banner de ponta a ponta */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease }}
        className="relative aspect-[736/414] w-full overflow-hidden bg-ink sm:aspect-[2/1] lg:aspect-[21/8]"
      >
        <Image
          src="/images/banner-iphones.jpg"
          alt="Linha de iPhones disponíveis na Reis iPhones"
          fill
          sizes="100vw"
          className="object-cover"
          loading="eager"
          fetchPriority="high"
        />
      </motion.div>

      <div className="container-page relative pb-14 pt-10 sm:pt-14 lg:pb-20">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="mx-auto max-w-3xl text-center"
        >
          {headline && (
            <Link href={`/produtos/${headline.slug}`} className="group inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-soft transition hover:border-brand/40">
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">Novo</span>
              {headline.name} já disponível para reserva
              <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
            </Link>
          )}
          <h1 className="mt-6 text-balance text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.25rem]">
            Seu próximo iPhone
            <span className="block text-muted">com quem entende</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-muted">
            Novos lacrados e seminovos revisados, com garantia. Reserve pelo site, confira o aparelho e pague só na hora de levar.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <ButtonLink href="/produtos" size="lg">
              Ver iPhones <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/produtos?condicao=used" size="lg" variant="outline">
              Seminovos revisados
            </ButtonLink>
          </div>
          <ul className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-3 text-left text-xs text-muted">
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><Store className="size-4 text-ink" /> Pague na retirada</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><ShieldCheck className="size-4 text-ink" /> Garantia em todos</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><MessageCircle className="size-4 text-ink" /> Atendimento humano</li>
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
