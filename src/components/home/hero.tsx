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
    // Fundo no mesmo tom escuro da foto: texto e imagem formam uma peça só, de ponta a ponta.
    <section className="relative overflow-hidden bg-[#02030a] text-white">
      <div aria-hidden className="pointer-events-none absolute -left-40 top-1/3 h-[480px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(37_99_235/0.22),transparent)]" />
      <div className="relative mx-auto grid max-w-[1600px] items-center lg:min-h-[620px] lg:grid-cols-[1fr_1.05fr]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="relative z-10 order-2 px-6 pb-14 text-center sm:px-12 lg:order-1 lg:py-20 lg:pl-[max(3rem,calc((100vw-1280px)/2))] lg:pr-6 lg:text-left"
        >
          {headline && (
            <Link href={`/produtos/${headline.slug}`} className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:border-white/30">
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">Novo</span>
              {headline.name} já disponível para reserva
              <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
            </Link>
          )}
          <h1 className="mt-6 text-balance text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-[4.25rem]">
            Seu próximo iPhone
            <span className="block text-white/55">com quem entende</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-white/70 lg:mx-0">
            Novos lacrados e seminovos revisados, com garantia. Reserve pelo site, confira o aparelho e pague só na hora de levar.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <ButtonLink href="/produtos" size="lg">
              Ver iPhones <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/produtos?condicao=used" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">
              Seminovos revisados
            </ButtonLink>
          </div>
          <ul className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-3 text-left text-xs text-white/60 lg:mx-0">
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><Store className="size-4 text-white" /> Pague na retirada</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><ShieldCheck className="size-4 text-white" /> Garantia em todos</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><MessageCircle className="size-4 text-white" /> Atendimento humano</li>
          </ul>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease }}
          className="relative order-1 mx-auto aspect-[872/828] w-full max-w-[560px] lg:order-2 lg:max-w-[680px]"
        >
          <Image
            src="/images/banner-iphones.jpg"
            alt="Linha de iPhones disponíveis na Reis iPhones"
            fill
            sizes="(min-width: 1024px) 680px, (min-width: 640px) 560px, 100vw"
            quality={90}
            className="object-cover"
            loading="eager"
            fetchPriority="high"
          />
          {/* Esfuma as bordas da foto no fundo */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-[#02030a] to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1/6 bg-gradient-to-l from-[#02030a] to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/6 bg-gradient-to-b from-[#02030a] to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#02030a] to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
