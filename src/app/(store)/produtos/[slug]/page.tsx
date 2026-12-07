import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, getProductBySlug, getProductReviews, relatedProducts } from "@/features/catalog/queries";
import { effectivePrice, minPrice } from "@/features/catalog/pricing";
import { ProductExperience } from "@/components/product/product-experience";
import { ProductGrid } from "@/components/product/product-card";
import { ReviewForm } from "@/components/product/review-form";
import { Stars } from "@/components/home/sections";
import { SectionHeading } from "@/components/ui/card";
import { storeConfig } from "@/config/store";
import { conditionLabel, conservationLabel } from "@/lib/labels";
import { formatDate, formatPrice, formatStorage } from "@/utils/format";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produto não encontrado" };
  const price = minPrice(product);
  const description =
    product.seo_description ??
    `${product.name} ${product.variants.some((v) => v.condition === "used") ? "novo e seminovo" : "novo"}${price ? ` a partir de ${formatPrice(price)}` : ""}. Reserve na Reis iPhones e pague presencialmente.`;
  const image = product.images[0]?.url;
  return {
    title: product.seo_title ?? `${product.name}: preço e estoque`,
    description,
    alternates: { canonical: `/produtos/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      url: `/produtos/${product.slug}`,
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, catalog] = await Promise.all([getProductReviews(product.id), getCatalog()]);
  const related = relatedProducts(catalog, product);
  const active = product.variants.filter((v) => v.is_active);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const storages = [...new Set(active.map((v) => v.storage_gb))].sort((a, b) => a - b);
  const colors = [...new Set(active.map((v) => v.color_name))];
  const conditions = [...new Set(active.map((v) => v.condition))];
  const grades = [...new Set(active.map((v) => v.conservation).filter(Boolean))] as (keyof typeof conservationLabel)[];
  const warranties = [...new Set(active.map((v) => `${v.warranty_months} meses (${conditionLabel[v.condition].toLowerCase()})`))];

  const prices = active.map(effectivePrice);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: active[0]?.sku,
    brand: { "@type": "Brand", name: "Apple" },
    ...(product.images.length ? { image: product.images.map((i) => i.url) } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "BRL",
      lowPrice: (Math.min(...prices) / 100).toFixed(2),
      highPrice: (Math.max(...prices) / 100).toFixed(2),
      offerCount: active.length,
      availability: active.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: storeConfig.name },
    },
    ...(reviews.length
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length } }
      : {}),
  };

  return (
    <div className="container-page pb-28 pt-6 sm:pb-0 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Trilha" className="mb-6 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Início</Link> / <Link href="/produtos" className="hover:text-ink">iPhones</Link>
        {product.category && <> / <Link href={`/produtos?categoria=${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link></>}
      </nav>

      <ProductExperience product={product} />

      <div className="mt-20 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="descricao" className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <h2 id="descricao" className="text-xl font-semibold">Descrição</h2>
          <div className="mt-4 space-y-3 whitespace-pre-line text-pretty text-[15px] leading-relaxed text-muted">{product.description}</div>
        </section>

        <section aria-labelledby="especificacoes" className="rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <h2 id="especificacoes" className="text-xl font-semibold">Especificações</h2>
          <dl className="mt-4 divide-y divide-line text-[15px]">
            {[
              ["Modelo", product.model],
              ["Armazenamento", storages.map(formatStorage).join(", ")],
              ["Cores", colors.join(", ")],
              ["Condição", conditions.map((c) => conditionLabel[c]).join(" e ")],
              ...(grades.length ? [["Conservação (seminovos)", grades.map((g) => conservationLabel[g]).join(", ")]] : []),
              ["Garantia", warranties.join(" · ")],
              ...product.specs.map((s) => [s.label, s.value]),
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[42%_1fr] gap-4 py-3">
                <dt className="text-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted">
            Para a ficha técnica completa do modelo, consulte o site oficial do fabricante. Informamos aqui apenas dados conferidos pela loja.
          </p>
        </section>
      </div>

      <section aria-labelledby="avaliacoes" className="mt-20">
        <SectionHeading eyebrow="Avaliações" title={reviews.length ? `${avg.toFixed(1)} de 5 · ${reviews.length} ${reviews.length === 1 ? "avaliação" : "avaliações"}` : "Ainda sem avaliações"} />
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            {reviews.length ? (
              reviews.map((r) => (
                <article key={r.id} className="rounded-3xl bg-white p-6 shadow-soft">
                  <div className="flex items-center justify-between gap-3">
                    <Stars rating={r.rating} />
                    <time className="text-xs text-muted" dateTime={r.created_at}>{formatDate(r.created_at)}</time>
                  </div>
                  {r.title && <h3 className="mt-3 font-semibold">{r.title}</h3>}
                  <p className="mt-1.5 text-[15px] text-muted">{r.comment}</p>
                  <p className="mt-3 text-xs font-medium text-ink">{r.author_name} · compra confirmada</p>
                </article>
              ))
            ) : (
              <p className="rounded-3xl bg-white p-6 text-muted shadow-soft">Seja o primeiro a avaliar depois da sua compra.</p>
            )}
          </div>
          <ReviewForm productId={product.id} productSlug={product.slug} />
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="relacionados" className="mt-20">
          <SectionHeading eyebrow="Você também pode gostar" title="Produtos relacionados" />
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
