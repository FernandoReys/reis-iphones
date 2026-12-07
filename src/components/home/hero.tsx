"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ShieldCheck, Store, MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { DeviceArt } from "@/components/product/device-art";
import type { ArtStyle } from "@/types/catalog";

export interface HeroDevice {
  color: string;
  style: ArtStyle;
  name: string;
}

export function Hero({ devices, headline }: { devices: HeroDevice[]; headline: { name: string; slug: string } | null }) {
  const reduce = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-ice">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(37_99_235/0.12),transparent)]" />
      <div className="container-page relative grid items-center gap-10 pb-14 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24 lg:pt-20">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="text-center lg:text-left"
        >
          {headline && (
            <Link href={`/produtos/${headline.slug}`} className="group inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-soft transition hover:border-brand/40">
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">Novo</span>
              {headline.name} já disponível para reserva
              <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
            </Link>
          )}
          <h1 className="mt-6 text-balance text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.25rem]">
            Seu próximo iPhone,
            <span className="block text-muted">com quem entende.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-muted lg:mx-0">
            Novos lacrados e seminovos revisados, com garantia. Reserve pelo site, confira o aparelho e pague só na hora de levar.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <ButtonLink href="/produtos" size="lg">
              Ver iPhones <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/produtos?condicao=used" size="lg" variant="outline">
              Seminovos revisados
            </ButtonLink>
          </div>
          <ul className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-3 text-left text-xs text-muted lg:mx-0">
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><Store className="size-4 text-ink" /> Pague na retirada</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><ShieldCheck className="size-4 text-ink" /> Garantia em todos</li>
            <li className="flex flex-col gap-1.5 sm:flex-row sm:items-center"><MessageCircle className="size-4 text-ink" /> Atendimento humano</li>
          </ul>
        </motion.div>

        <div className="relative mx-auto flex h-[340px] w-full max-w-lg items-end justify-center sm:h-[440px] lg:h-[520px]">
          <div aria-hidden className="absolute bottom-4 h-10 w-3/4 rounded-[100%] bg-ink/10 blur-2xl" />
          {devices.slice(0, 3).map((d, i) => {
            const pos = [
              { x: "-58%", rotate: -9, scale: 0.86, z: 1, delay: 0.25 },
              { x: "0%", rotate: 0, scale: 1, z: 3, delay: 0.1 },
              { x: "58%", rotate: 9, scale: 0.86, z: 2, delay: 0.35 },
            ][devices.length === 1 ? 1 : i];
            return (
              <motion.div
                key={`${d.name}-${i}`}
                className="absolute bottom-6 h-[88%]"
                style={{ zIndex: pos.z }}
                initial={reduce ? false : { opacity: 0, y: 60, x: pos.x, rotate: pos.rotate, scale: pos.scale }}
                animate={{ opacity: 1, y: 0, x: pos.x, rotate: pos.rotate, scale: pos.scale }}
                transition={{ duration: 0.9, delay: pos.delay, ease }}
              >
                <motion.div
                  className="h-full"
                  animate={reduce ? undefined : { y: [0, -8, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: i * 0.8 }}
                >
                  <DeviceArt color={d.color} style={d.style} title={d.name} />
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
