import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CreditCard, MessageCircle, RefreshCw, ShieldCheck, Star, Store } from "lucide-react";
import type { Category, Product, Review } from "@/types/catalog";
import { SectionHeading } from "@/components/ui/card";
import { ProductGrid } from "@/components/product/product-card";
import { DeviceArt } from "@/components/product/device-art";
import { Reveal } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";
import { NewsletterForm } from "./newsletter-form";
import { cheapestVariant } from "@/features/catalog/pricing";
import { formatDate } from "@/utils/format";

export function ProductSection({
  id,
  eyebrow,
  title,
  description,
  products,
  href,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  products: Product[];
  href: string;
}) {
  if (!products.length) return null;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="container-page mt-20 sm:mt-28">
      <Reveal>
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={
            <Link href={href} className="group inline-flex items-center gap-1.5 text-sm font-medium text-brand">
              Ver todos <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Link>
          }
        />
      </Reveal>
      <Reveal delay={0.05}>
        <ProductGrid products={products} />
      </Reveal>
    </section>
  );
}

export function CategoriesSection({ categories, products }: { categories: Category[]; products: Product[] }) {
  const items = categories
    .map((c) => {
      const inCat = products.filter((p) => p.category_id === c.id);
      const sample = inCat[0];
      return { ...c, count: inCat.length, color: sample ? cheapestVariant(sample)?.color_hex : undefined, style: sample?.art_style };
    })
    .filter((c) => c.count > 0);
  if (!items.length) return null;

  return (
    <section aria-labelledby="categorias-title" className="container-page mt-20 sm:mt-28">
      <Reveal>
        <SectionHeading eyebrow="Categorias" title="Encontre pela linha" />
      </Reveal>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {items.map((c) => (
          <Link
            key={c.id}
            href={`/produtos?categoria=${c.slug}`}
            className="group relative flex h-56 w-40 shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-lift sm:w-auto"
          >
            <span className="text-base font-semibold text-ink">{c.name}</span>
            <span className="text-xs text-muted">{c.count} {c.count === 1 ? "modelo" : "modelos"}</span>
            <div className="absolute -bottom-8 right-3 h-40 transition duration-500 group-hover:-translate-y-2 group-hover:rotate-3">
              <DeviceArt color={c.color} style={c.style} title="" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PromoBanner() {
  // Faixa de ponta a ponta: o fundo branco é o mesmo da foto, então texto e imagem viram uma peça só.
  return (
    <section className="relative mt-20 overflow-hidden bg-white sm:mt-28">
      <div className="mx-auto grid max-w-[1600px] items-center lg:min-h-[640px] lg:grid-cols-2">
        <div className="relative order-2 px-6 pb-14 text-center sm:px-12 lg:order-1 lg:py-24 lg:pl-[max(3rem,calc((100vw-1280px)/2))] lg:pr-8 lg:text-left">
          <Reveal>
            <p className="text-sm font-medium text-brand">Seminovos revisados</p>
            <h2 className="mt-3 text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl">
              Mais iPhone pelo mesmo investimento
            </h2>
            <p className="mx-auto mt-5 max-w-md text-pretty text-lg text-muted lg:mx-0">
              Cada seminovo é revisado antes de entrar no catálogo, com estado de conservação informado por unidade e garantia da loja.
            </p>
            <ButtonLink href="/produtos?condicao=used" size="lg" className="mt-8">
              Ver seminovos <ArrowRight className="size-4" />
            </ButtonLink>
          </Reveal>
        </div>
        <div className="relative order-1 aspect-square w-full lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[640px]">
          <Image
            src="/images/banner-seminovos.jpg"
            alt="iPhones seminovos em várias cores"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain object-center lg:object-left"
          />
          {/* Esfuma as bordas da foto no fundo branco */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-white to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/5 bg-gradient-to-r from-white to-transparent lg:block" />
        </div>
      </div>
    </section>
  );
}

const benefits = [
  { icon: Store, title: "Pague só na retirada", text: "Reserve online e pague presencialmente, depois de conferir o aparelho." },
  { icon: ShieldCheck, title: "Garantia em todos", text: "Novos e seminovos com prazo de garantia informado em cada unidade." },
  { icon: BadgeCheck, title: "Seminovos revisados", text: "Estado de conservação real, descrito por unidade, sem surpresas." },
  { icon: CreditCard, title: "Pix, cartão ou dinheiro", text: "Parcelamento no cartão direto na loja, na hora do pagamento." },
  { icon: MessageCircle, title: "Atendimento humano", text: "Fale com a nossa equipe pelo WhatsApp antes, durante e depois." },
  { icon: RefreshCw, title: "Ajuda na configuração", text: "Transferimos seus dados e deixamos o iPhone pronto para usar." },
];

export function BenefitsSection() {
  return (
    <section aria-labelledby="beneficios-title" className="container-page mt-20 sm:mt-28">
      <Reveal>
        <SectionHeading eyebrow="Por que a Reis" title="Comprar iPhone sem insegurança" />
      </Reveal>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {benefits.map((b, i) => (
          <Reveal key={b.title} delay={i * 0.04}>
            <div className="h-full rounded-3xl bg-white p-6 shadow-soft">
              <div className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
                <b.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold text-ink">{b.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{b.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <div className={className} aria-label={`${rating} de 5 estrelas`} role="img">
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className={i < Math.round(rating) ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-line"} />
        ))}
      </div>
    </div>
  );
}

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  return (
    <section aria-labelledby="avaliacoes-title" className="container-page mt-20 sm:mt-28">
      <Reveal>
        <SectionHeading eyebrow="Avaliações" title="Quem comprou, conta" description="Avaliações publicadas por clientes com compra confirmada na loja." />
      </Reveal>
      {reviews.length ? (
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {reviews.map((r) => (
            <figure key={r.id} className="w-[82%] shrink-0 snap-start rounded-3xl bg-white p-6 shadow-soft md:w-auto">
              <Stars rating={r.rating} />
              {r.title && <p className="mt-4 font-semibold text-ink">{r.title}</p>}
              <blockquote className="mt-2 line-clamp-5 text-sm text-muted">“{r.comment}”</blockquote>
              <figcaption className="mt-5 text-xs text-muted">
                <span className="font-medium text-ink">{r.author_name}</span>
                {r.product && <> · {r.product.name}</>} · {formatDate(r.created_at)}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
          <p className="font-medium text-ink">As avaliações dos nossos clientes aparecem aqui.</p>
          <p className="mt-1 text-sm text-muted">Comprou com a gente? Avalie seu iPhone na página do produto depois da compra confirmada.</p>
        </div>
      )}
    </section>
  );
}

export function NewsletterSection() {
  return (
    <section className="container-page mt-20 sm:mt-28">
      <Reveal>
        <div className="flex flex-col items-start gap-6 rounded-[2rem] bg-gradient-to-br from-ink to-[#1e293b] p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ofertas antes de todo mundo</h2>
            <p className="mt-2 max-w-md text-white/70">Receba por e-mail quando chegarem lançamentos e seminovos com preço especial. Sem spam.</p>
          </div>
          <NewsletterForm />
        </div>
      </Reveal>
    </section>
  );
}
