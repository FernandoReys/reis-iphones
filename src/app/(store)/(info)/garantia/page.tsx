import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CheckCircle2, FileText, MessageCircle, PackageCheck, ScanSearch, Scale, Wrench, XCircle } from "lucide-react";
import { PageHero, HeroStats } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { getCatalog } from "@/features/catalog/queries";
import { whatsappLink } from "@/config/store";

export const metadata: Metadata = {
  title: "Garantia",
  description: "Prazos de garantia para iPhones novos e seminovos vendidos pela Reis iPhones, o que a garantia cobre e como acionar.",
  alternates: { canonical: "/garantia" },
};

export const revalidate = 3600;

const months = (n: number) => `${n} ${n === 1 ? "mês" : "meses"}`;

export default async function WarrantyPage() {
  // Prazos reais do catálogo (por variação ativa), em vez de números fixos no texto.
  const variants = (await getCatalog()).flatMap((p) => p.variants.filter((v) => v.is_active));
  const range = (cond: "new" | "used") => {
    const m = variants.filter((v) => v.condition === cond).map((v) => v.warranty_months);
    return m.length ? { min: Math.min(...m), max: Math.max(...m) } : null;
  };
  const novos = range("new");
  const semi = range("used");
  const label = (r: { min: number; max: number } | null) =>
    !r ? "Na página do produto" : r.min === r.max ? months(r.min) : `${months(r.min)} a ${months(r.max)}`;
  const wa = whatsappLink("Olá! Preciso de ajuda com a garantia do meu iPhone.");

  return (
    <>
      <PageHero
        eyebrow="Garantia Reis iPhones"
        title="Compre tranquilo. Seu iPhone tem garantia"
        description="Todo aparelho vendido pela Reis iPhones, novo ou seminovo, sai com garantia. O prazo de cada unidade aparece na página do produto e no seu pedido."
        crumbs={[{ label: "Garantia" }]}
      >
        <HeroStats
          items={[
            { label: "iPhones novos", value: label(novos) },
            { label: "Seminovos revisados", value: label(semi) },
            { label: "Garantia legal mínima", value: "90 dias" },
          ]}
        />
      </PageHero>

      <div className="container-page mt-14 space-y-20 sm:mt-20 sm:space-y-28">
        {/* Novos x seminovos */}
        <section className="grid gap-5 md:grid-cols-2">
          <PlanCard
            icon={<PackageCheck className="size-5" />}
            title="iPhones novos"
            period={label(novos)}
            items={["Lacrados de fábrica", "Com nota fiscal da Reis iPhones", "Prazo informado em cada variação do produto"]}
          />
          <PlanCard
            icon={<BadgeCheck className="size-5" />}
            title="Seminovos revisados"
            period={label(semi)}
            items={[
              "Revisados antes de entrar no catálogo",
              "Estado de conservação informado por unidade",
              "Nunca menos que os 90 dias da garantia legal",
            ]}
          />
        </section>

        {/* Cobertura */}
        <section>
          <SectionTitle eyebrow="Cobertura" title="O que a garantia cobre" />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl bg-white p-7 shadow-soft sm:p-8">
              <h3 className="flex items-center gap-2 font-semibold text-ink"><CheckCircle2 className="size-5 text-success" /> Está coberto</h3>
              <ul className="mt-5 space-y-3 text-ink/80">
                <li className="flex gap-3"><Dot tone="ok" /> Defeitos de funcionamento do aparelho</li>
                <li className="flex gap-3"><Dot tone="ok" /> Problemas que surgirem com o uso normal, dentro do prazo</li>
              </ul>
            </div>
            <div className="rounded-3xl bg-white p-7 shadow-soft sm:p-8">
              <h3 className="flex items-center gap-2 font-semibold text-ink"><XCircle className="size-5 text-danger" /> Não está coberto</h3>
              <ul className="mt-5 space-y-3 text-ink/80">
                <li className="flex gap-3"><Dot tone="no" /> Danos por queda ou impacto</li>
                <li className="flex gap-3"><Dot tone="no" /> Contato com líquidos</li>
                <li className="flex gap-3"><Dot tone="no" /> Mau uso do aparelho</li>
                <li className="flex gap-3"><Dot tone="no" /> Reparos feitos por terceiros</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Como acionar */}
        <section>
          <SectionTitle eyebrow="Passo a passo" title="Como acionar a garantia" />
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: <MessageCircle className="size-5" />, title: "Fale com a gente", text: "Chame no WhatsApp ou pelos canais de contato e informe o número do seu pedido." },
              { icon: <ScanSearch className="size-5" />, title: "Avaliamos o aparelho", text: "Nossa equipe analisa o defeito relatado para confirmar a cobertura." },
              { icon: <Wrench className="size-5" />, title: "Resolvemos", text: "Fazemos o reparo, a troca ou a devolução do valor, conforme o Código de Defesa do Consumidor." },
            ].map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-white p-7 shadow-soft sm:p-8">
                <span className="absolute right-7 top-7 text-5xl font-semibold tracking-tight text-ink/[0.06]">{i + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">{s.icon}</span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-ink/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Base legal */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="flex gap-4 rounded-3xl border border-line p-7 sm:p-8">
            <Scale className="mt-0.5 size-5 shrink-0 text-ink" />
            <div>
              <h3 className="font-semibold text-ink">Garantia legal</h3>
              <p className="mt-2 text-ink/70">
                Produtos duráveis têm 90 dias de garantia legal pelo Código de Defesa do Consumidor (art. 26). A garantia da loja nunca é menor que isso.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-3xl border border-line p-7 sm:p-8">
            <FileText className="mt-0.5 size-5 shrink-0 text-ink" />
            <div>
              <h3 className="font-semibold text-ink">Trocas e devoluções</h3>
              <p className="mt-2 text-ink/70">
                Arrependimento em compras com entrega, cancelamento de reserva e defeitos.{" "}
                <Link href="/trocas-e-devolucoes" className="font-medium text-brand hover:underline">Ver como funciona</Link>
              </p>
            </div>
          </div>
        </section>

        {/* Chamada final */}
        <section className="relative overflow-hidden rounded-[2rem] bg-[#02030a] px-7 py-12 text-center text-white sm:px-12 sm:py-16">
          <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[360px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgb(37_99_235/0.25),transparent)]" />
          <h2 className="relative text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Ficou com alguma dúvida sobre a garantia?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/65">Nossa equipe responde e ajuda você antes, durante e depois da compra.</p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {wa ? (
              <ButtonLink href={wa} target="_blank" rel="noopener noreferrer" size="lg">
                <MessageCircle className="size-4" /> Falar no WhatsApp
              </ButtonLink>
            ) : (
              <ButtonLink href="/contato" size="lg">Fale com a gente</ButtonLink>
            )}
            <ButtonLink href="/produtos" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">
              Ver iPhones
            </ButtonLink>
          </div>
        </section>
      </div>
    </>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-brand">{eyebrow}</p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h2>
    </div>
  );
}

function PlanCard({ icon, title, period, items }: { icon: React.ReactNode; title: string; period: string; items: string[] }) {
  return (
    <div className="rounded-3xl bg-white p-7 shadow-soft sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-ink text-white">{icon}</span>
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
      </div>
      <p className="mt-6 text-sm text-muted">Prazo de garantia</p>
      <p className="text-3xl font-semibold tracking-tight text-ink">{period}</p>
      <ul className="mt-6 space-y-3 border-t border-line pt-6 text-ink/80">
        {items.map((t) => (
          <li key={t} className="flex gap-3"><Dot tone="ok" /> {t}</li>
        ))}
      </ul>
    </div>
  );
}

function Dot({ tone }: { tone: "ok" | "no" }) {
  return <span aria-hidden className={`mt-2 size-1.5 shrink-0 rounded-full ${tone === "ok" ? "bg-success" : "bg-danger"}`} />;
}
