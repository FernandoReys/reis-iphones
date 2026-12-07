import { getCatalog, getCategories, getLatestReviews } from "@/features/catalog/queries";
import { cheapestVariant } from "@/features/catalog/pricing";
import { sortProducts } from "@/features/catalog/filters";
import { Hero, type HeroDevice } from "@/components/home/hero";
import {
  BenefitsSection,
  CategoriesSection,
  NewsletterSection,
  ProductSection,
  PromoBanner,
  ReviewsSection,
} from "@/components/home/sections";
import { storeConfig } from "@/config/store";

export const revalidate = 60;

export default async function HomePage() {
  const [products, categories, reviews] = await Promise.all([getCatalog(), getCategories(), getLatestReviews(6)]);

  const launches = sortProducts(products.filter((p) => p.is_new_release), "mais-recentes");
  const offers = products.filter((p) => p.is_on_sale || p.variants.some((v) => v.promo_price_cents)).slice(0, 4);
  const sold = products.filter((p) => p.sales_count > 0);
  // "Mais vendidos" só aparece com vendas reais; antes disso mostramos os destaques da loja.
  const bestsellers = sold.length >= 2 ? sortProducts(sold, "mais-vendidos").slice(0, 4) : [];
  const featured = sortProducts(products.filter((p) => p.is_featured), "relevancia").slice(0, 4);

  const heroSource = (launches.length ? launches : featured).slice(0, 3);
  const devices: HeroDevice[] = heroSource.map((p) => ({
    color: cheapestVariant(p)?.color_hex ?? "#d1d5db",
    style: p.art_style,
    name: p.name,
  }));
  const headline = launches[0] ? { name: launches[0].name, slug: launches[0].slug } : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: storeConfig.name,
    url: storeConfig.url,
    ...(storeConfig.address ? { address: storeConfig.address } : {}),
    ...(storeConfig.whatsapp ? { telephone: `+${storeConfig.whatsapp}` } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero devices={devices} headline={headline} />
      <ProductSection id="ofertas" eyebrow="Ofertas" title="Preços especiais desta semana" description="Condições válidas enquanto durar o estoque de cada unidade." products={offers} href="/produtos?ofertas=1" />
      {bestsellers.length ? (
        <ProductSection id="mais-vendidos" eyebrow="Mais vendidos" title="Os preferidos dos nossos clientes" products={bestsellers} href="/produtos?ordem=mais-vendidos" />
      ) : (
        <ProductSection id="destaques" eyebrow="Destaques" title="Escolhidos pela nossa equipe" products={featured} href="/produtos" />
      )}
      <PromoBanner />
      <ProductSection id="lancamentos" eyebrow="Lançamentos" title="Acabaram de chegar" products={launches.slice(0, 4)} href="/produtos?ordem=mais-recentes" />
      <CategoriesSection categories={categories} products={products} />
      <BenefitsSection />
      <ReviewsSection reviews={reviews} />
      <NewsletterSection />
    </>
  );
}
