import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { getCatalog, getCategories } from "@/features/catalog/queries";
import { applyFilters, buildFacets, parseFilters } from "@/features/catalog/filters";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { ProductGrid } from "@/components/product/product-card";
import { EmptyState } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === f.categoria);
  const title = cat
    ? `${cat.name}: novos e seminovos`
    : f.condicao?.length === 1
      ? f.condicao[0] === "new" ? "iPhones novos" : "iPhones seminovos revisados"
      : f.ofertas ? "Ofertas de iPhone" : "Todos os iPhones";
  return {
    title,
    description: cat?.description ?? "Veja preço e estoque atualizados de iPhones novos e seminovos e reserve com pagamento presencial.",
    alternates: { canonical: cat ? `/produtos?categoria=${cat.slug}` : "/produtos" },
  };
}

export default async function CatalogPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const [products, categories] = await Promise.all([getCatalog(), getCategories()]);
  const scoped = filters.categoria ? products.filter((p) => p.category?.slug === filters.categoria) : products;
  const results = applyFilters(products, filters);
  const facets = buildFacets(scoped);
  const category = categories.find((c) => c.slug === filters.categoria);

  const heading = filters.q
    ? `Resultados para “${filters.q}”`
    : category?.name ?? (filters.ofertas ? "Ofertas" : filters.condicao?.length === 1 ? (filters.condicao[0] === "new" ? "iPhones novos" : "iPhones seminovos") : "Todos os iPhones");

  return (
    <div className="container-page pt-8 sm:pt-12">
      <nav aria-label="Trilha" className="mb-3 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Início</Link> <span aria-hidden>/</span>{" "}
        <Link href="/produtos" className="hover:text-ink">iPhones</Link>
        {category && <> <span aria-hidden>/</span> <span className="text-ink">{category.name}</span></>}
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{heading}</h1>
      {category?.description && <p className="mt-2 max-w-2xl text-muted">{category.description}</p>}

      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href="/produtos" className={buttonClasses(!filters.categoria ? "dark" : "outline", "sm")}>Todos</Link>
        {categories.map((c) => (
          <Link key={c.slug} href={`/produtos?categoria=${c.slug}`} className={buttonClasses(filters.categoria === c.slug ? "dark" : "outline", "sm")}>
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:mt-10 lg:grid-cols-[280px_1fr] lg:gap-x-8 lg:gap-y-6">
        <CatalogFilters value={filters} facets={facets} total={results.length} />
        <div className="lg:col-start-2 lg:row-start-2">
          {results.length ? (
            <ProductGrid products={results} priorityCount={4} />
          ) : (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title="Nenhum iPhone com esses filtros"
              description="Tente remover algum filtro ou buscar por outro modelo."
              action={<Link href="/produtos" className={buttonClasses("dark")}>Ver todos os iPhones</Link>}
            />
          )}
        </div>
      </div>
    </div>
  );
}
